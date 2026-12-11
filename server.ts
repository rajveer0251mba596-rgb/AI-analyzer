import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Simple in-memory sliding-window rate limiter per IP for /api/analyze
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateLimitMap.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitMap.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  rateLimitMap.set(ip, timestamps);
  return true;
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    dataset_understanding: {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING, description: 'Clear executive summary of what this dataset represents based strictly on its columns and statistics.' },
        rows: { type: Type.INTEGER },
        columns: { type: Type.INTEGER },
        domain_guess: { type: Type.STRING, description: 'Likely business or academic domain inferred from the column names and sample values.' },
        data_quality_observations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Specific observations grounded in the deterministic profile (missingness, duplicates, constant columns, outliers, mixed formats).',
        },
      },
      required: ['summary', 'rows', 'columns', 'domain_guess', 'data_quality_observations'],
    },
    analytical_objectives: {
      type: Type.ARRAY,
      description: '1 to 4 realistic analytical objectives suited to this dataset. Do not invent a target variable if none is appropriate.',
      items: {
        type: Type.OBJECT,
        properties: {
          objective: { type: Type.STRING },
          task_category: {
            type: Type.STRING,
            description: 'Must be one of: Supervised Regression, Supervised Classification, Unsupervised Clustering, Time-Series Forecasting, Anomaly Detection, Statistical & Exploratory',
          },
          business_problem: { type: Type.STRING },
          target_variable: { type: Type.STRING, nullable: true, description: 'Exact column name from dataset if supervised/forecasting, or null if unsupervised/exploratory/unsuitable.' },
          target_rationale: { type: Type.STRING, description: 'Why this target column was selected or why no target variable is forced.' },
          input_variables: { type: Type.ARRAY, items: { type: Type.STRING } },
          approach: { type: Type.STRING },
          justification: { type: Type.STRING },
          is_feasible: { type: Type.BOOLEAN },
          feasibility_note: { type: Type.STRING },
          best_algorithm: { type: Type.STRING, description: 'Name of the rank-1 algorithm for this objective.' },
          ranked_algorithms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                rank: { type: Type.INTEGER },
                suitability: { type: Type.STRING, description: 'Detailed suitability explanation tied directly to dataset dimensions, types, missingness, and relationships.' },
                suitability_level: { type: Type.STRING, description: 'One of: Optimal, Strong, Moderate, Conditional' },
                reason: { type: Type.STRING },
                why_matches_dataset: { type: Type.STRING },
                required_inputs: { type: Type.ARRAY, items: { type: Type.STRING } },
                target_variable: { type: Type.STRING, nullable: true },
                interpretability: { type: Type.STRING, description: 'High, Medium, or Low' },
                computational_complexity: { type: Type.STRING, description: 'Low, Medium, or High' },
                scalability: { type: Type.STRING, description: 'High, Medium, or Low' },
                advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
                preprocessing: { type: Type.ARRAY, items: { type: Type.STRING } },
                evaluation_metrics: { type: Type.ARRAY, items: { type: Type.STRING } },
                business_application: { type: Type.STRING },
              },
              required: [
                'name',
                'rank',
                'suitability',
                'suitability_level',
                'reason',
                'why_matches_dataset',
                'required_inputs',
                'interpretability',
                'computational_complexity',
                'scalability',
                'advantages',
                'limitations',
                'preprocessing',
                'evaluation_metrics',
                'business_application',
              ],
            },
          },
          business_application: { type: Type.STRING },
          expected_outcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
          limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'objective',
          'task_category',
          'business_problem',
          'target_rationale',
          'input_variables',
          'approach',
          'justification',
          'is_feasible',
          'feasibility_note',
          'best_algorithm',
          'ranked_algorithms',
          'business_application',
          'expected_outcomes',
          'limitations',
        ],
      },
    },
    statistical_techniques: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          category: { type: Type.STRING },
          purpose: { type: Type.STRING },
          when_to_use: { type: Type.STRING },
          applicable_columns: { type: Type.ARRAY, items: { type: Type.STRING } },
          expected_insight: { type: Type.STRING },
        },
        required: ['name', 'category', 'purpose', 'when_to_use', 'applicable_columns', 'expected_insight'],
      },
    },
    preprocessing_recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          step: { type: Type.STRING },
          category: { type: Type.STRING },
          priority: { type: Type.STRING, description: 'Essential, Recommended, or Optional' },
          target_columns: { type: Type.ARRAY, items: { type: Type.STRING } },
          action: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ['step', 'category', 'priority', 'target_columns', 'action', 'rationale'],
      },
    },
    business_insights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          domain: { type: Type.STRING },
          finding: { type: Type.STRING },
          management_implication: { type: Type.STRING },
          action_item: { type: Type.STRING },
          expected_outcome: { type: Type.STRING },
        },
        required: ['title', 'domain', 'finding', 'management_implication', 'action_item', 'expected_outcome'],
      },
    },
    final_recommendation: {
      type: Type.STRING,
      description: 'Executive closing advisory synthesis with explicit reminder that recommendations are analytical guidance, not trained model metrics.',
    },
  },
  required: [
    'dataset_understanding',
    'analytical_objectives',
    'statistical_techniques',
    'preprocessing_recommendations',
    'business_insights',
    'final_recommendation',
  ],
};

function sanitizeCompactProfile(profile: Record<string, unknown>) {
  const columns = Array.isArray(profile.columns) ? profile.columns : [];
  const compactColumns = columns.slice(0, 60).map((c: Record<string, unknown>) => ({
    name: String(c.name ?? '').slice(0, 100),
    detectedType: c.detectedType,
    nonNullCount: c.nonNullCount,
    missingCount: c.missingCount,
    missingPercentage: c.missingPercentage,
    uniqueCount: c.uniqueCount,
    isConstant: c.isConstant,
    isPotentialId: c.isPotentialId,
    inconsistentFormatCount: c.inconsistentFormatCount,
    inconsistencyNotes: Array.isArray(c.inconsistencyNotes) ? c.inconsistencyNotes.slice(0, 5) : [],
    mean: c.mean,
    median: c.median,
    stdDev: c.stdDev,
    min: c.min,
    max: c.max,
    outlierCount: c.outlierCount,
    mostFrequentValue: c.mostFrequentValue !== null && c.mostFrequentValue !== undefined ? String(c.mostFrequentValue).slice(0, 80) : null,
    topCategories: Array.isArray(c.topCategories) ? c.topCategories.slice(0, 5) : [],
    minDate: c.minDate,
    maxDate: c.maxDate,
  }));

  return {
    fileName: String(profile.fileName ?? 'dataset').slice(0, 150),
    fileType: profile.fileType,
    rowCount: Number(profile.rowCount ?? 0),
    columnCount: Number(profile.columnCount ?? 0),
    overallMissingPercentage: profile.overallMissingPercentage,
    duplicateRowCount: profile.duplicateRowCount,
    duplicatePercentage: profile.duplicatePercentage,
    constantColumns: Array.isArray(profile.constantColumns) ? profile.constantColumns.slice(0, 20) : [],
    numericalColumns: Array.isArray(profile.numericalColumns) ? profile.numericalColumns.slice(0, 30) : [],
    categoricalColumns: Array.isArray(profile.categoricalColumns) ? profile.categoricalColumns.slice(0, 30) : [],
    dateTimeColumns: Array.isArray(profile.dateTimeColumns) ? profile.dateTimeColumns.slice(0, 15) : [],
    textColumns: Array.isArray(profile.textColumns) ? profile.textColumns.slice(0, 20) : [],
    booleanColumns: Array.isArray(profile.booleanColumns) ? profile.booleanColumns.slice(0, 15) : [],
    qualityBreakdown: profile.qualityBreakdown,
    qualityIssues: Array.isArray(profile.qualityIssues) ? profile.qualityIssues.slice(0, 20) : [],
    outlierSummary: profile.outlierSummary,
    strongestCorrelations: (profile.correlationMatrix as { strongestPairs?: unknown[] } | undefined)?.strongestPairs ?? [],
    deterministicPreprocessingFlags: Array.isArray(profile.deterministicPreprocessingFlags)
      ? profile.deterministicPreprocessingFlags.slice(0, 15)
      : [],
    columns: compactColumns,
  };
}

function sanitizeSampleRows(rows: unknown): Record<string, unknown>[] {
  if (!Array.isArray(rows)) return [];
  return rows.slice(0, 12).map((row) => {
    if (!row || typeof row !== 'object') return {};
    const out: Record<string, unknown> = {};
    const entries = Object.entries(row as Record<string, unknown>).slice(0, 35);
    for (const [k, v] of entries) {
      if (typeof v === 'string') {
        out[k.slice(0, 80)] = v.slice(0, 100);
      } else {
        out[k.slice(0, 80)] = v;
      }
    }
    return out;
  });
}

function validateGeminiReport(data: unknown): data is Record<string, unknown> {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  if (!obj.dataset_understanding || typeof obj.dataset_understanding !== 'object') return false;
  if (!Array.isArray(obj.analytical_objectives) || obj.analytical_objectives.length === 0) return false;
  if (!Array.isArray(obj.statistical_techniques)) return false;
  if (!Array.isArray(obj.preprocessing_recommendations)) return false;
  if (!Array.isArray(obj.business_insights)) return false;
  if (typeof obj.final_recommendation !== 'string' || !obj.final_recommendation.trim()) return false;

  for (const item of obj.analytical_objectives) {
    if (!item || typeof item !== 'object') return false;
    const o = item as Record<string, unknown>;
    if (typeof o.objective !== 'string' || !Array.isArray(o.ranked_algorithms)) return false;
  }
  return true;
}

async function callGeminiWithRetry(prompt: string, systemInstruction: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('GEMINI_API_KEY is not configured on the server. Please set GEMINI_API_KEY in Settings > Secrets.');
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const maxAttempts = 3;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: analysisResponseSchema,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Gemini returned an empty response.');
      }

      const parsed = JSON.parse(rawText);
      if (!validateGeminiReport(parsed)) {
        throw new Error('Gemini returned incomplete JSON schema structure.');
      }
      return parsed;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('incomplete JSON');

      if (attempt < maxAttempts && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1200));
        continue;
      }
      break;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Failed to generate AI analysis.');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'DataMind AI Server', geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait a minute before running another AI analysis.',
      });
      return;
    }

    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object' || !body.profile || typeof body.profile !== 'object') {
        res.status(400).json({ error: 'Invalid request payload: deterministic dataset profile is required.' });
        return;
      }

      const compactProfile = sanitizeCompactProfile(body.profile as Record<string, unknown>);
      if (!compactProfile.rowCount || !compactProfile.columnCount || compactProfile.columns.length === 0) {
        res.status(400).json({ error: 'Dataset must contain at least 1 row and 1 column.' });
        return;
      }

      const objectivePreference =
        typeof body.objectivePreference === 'string' && body.objectivePreference.trim()
          ? body.objectivePreference.trim().slice(0, 200)
          : 'I am not sure – Let AI decide';

      const businessContext =
        typeof body.businessContext === 'string' && body.businessContext.trim()
          ? body.businessContext.trim().slice(0, 500)
          : 'General executive business analytics and decision support';

      const sampleRows = sanitizeSampleRows(body.sampleRows);

      const systemInstruction = `You are DataMind AI, a principal data scientist, applied machine learning architect, and MBA business analytics advisor.
Your job is to evaluate an unseen uploaded dataset using ONLY the deterministic statistical profile and representative sample rows provided.

STRICT SCIENTIFIC & HONESTY RULES:
1. Never invent columns, statistics, row counts, or findings unsupported by the provided profile and samples.
2. Never fabricate accuracy percentages, R2 scores, RMSE values, AUC scores, or model benchmark numbers. Explicitly emphasize that algorithm rankings are analytical recommendations prior to model training.
3. Never force a target variable when no suitable target variable exists (for example, purely descriptive tables, transactional logs without labels, or tiny datasets with < 15 rows). When a supervised prediction task is unsuitable, set target_variable to null, set is_feasible accordingly or propose Unsupervised/Exploratory/Statistical objectives instead, and explain why honestly.
4. Dynamically select and rank established machine learning algorithms (e.g. Linear/Logistic Regression, Ridge/Lasso, Decision Trees, Random Forest, Gradient Boosting, XGBoost, LightGBM, CatBoost, SVM, KNN, Naive Bayes, K-Means, DBSCAN, Hierarchical Clustering, PCA, Isolation Forest, ARIMA, SARIMA, Exponential Smoothing, Prophet, Neural Networks, Association Rules, etc.) strictly tailored to dataset size, dimensionality, data types, missingness, nonlinearity, temporal columns, outliers, and business interpretability.
5. Distinguish clearly between Supervised Regression, Supervised Classification, Unsupervised Clustering, Time-Series Forecasting, Anomaly Detection, and Statistical & Exploratory tasks.
6. Provide at least 2 distinct analytical objectives when the data supports them (or 1-2 honest exploratory/statistical objectives when supervised ML is unsuitable), and rank 2-4 algorithms per objective with Rank 1 clearly identified as best_algorithm.
7. Tailor business insights to MBA-level management decision making (marketing, sales, finance, retail, customer behavior, operations) grounded strictly in the observed dataset features.`;

      const prompt = `Analyze the following dataset profile and generate a comprehensive structured analytical advisory report.

USER ANALYTICAL OBJECTIVE PREFERENCE: ${objectivePreference}
USER BUSINESS CONTEXT: ${businessContext}

DETERMINISTIC DATASET PROFILE:
${JSON.stringify(compactProfile, null, 2)}

REPRESENTATIVE SAMPLE ROWS (${sampleRows.length} rows):
${JSON.stringify(sampleRows, null, 2)}

Return the complete JSON analysis adhering strictly to the schema.`;

      const report = await callGeminiWithRetry(prompt, systemInstruction);
      res.json({ report });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unexpected server error during Gemini analysis.';
      console.error('[/api/analyze] Error:', msg);

      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('GEMINI_API_KEY')) {
        res.status(401).json({
          error: 'Gemini API key is missing or invalid. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        res.status(429).json({
          error: 'Gemini API rate limit or quota reached. Please wait briefly and retry.',
        });
        return;
      }

      res.status(502).json({ error: msg });
    }
  });

  // Error middleware
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Server Error]', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DataMind AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
