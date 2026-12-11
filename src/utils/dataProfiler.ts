import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  CategoryFrequency,
  ColumnDataType,
  ColumnProfile,
  CorrelationMatrix,
  CorrelationPair,
  DataQualityIssue,
  DatasetProfile,
  HistogramBin,
  ParsedDataset,
} from '../types/analytics';

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB safeguard
const MISSING_TOKENS = new Set(['', 'na', 'n/a', 'null', 'nan', 'none', 'undefined', '-', '--', '?']);

export function isMissingValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return Number.isNaN(val);
  if (typeof val === 'string') {
    return MISSING_TOKENS.has(val.trim().toLowerCase());
  }
  return false;
}

function normalizeNumericString(raw: string): { valid: boolean; value: number | null; hadFormatting: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, value: null, hadFormatting: false };
  // Detect currency, commas, or percent formatting
  const hasFormatting = /^[$€£¥₹]|,|%$/.test(trimmed);
  const cleaned = trimmed.replace(/^[$€£¥₹\s]+|[,\s]+|%$/g, '').replace(/,/g, '');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(cleaned)) {
    return { valid: false, value: null, hadFormatting: false };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return { valid: false, value: null, hadFormatting: false };
  return { valid: true, value: num, hadFormatting: hasFormatting };
}

function classifyDateFormat(raw: string): string | null {
  const s = raw.trim();
  if (!s || /^\d+$/.test(s)) return null; // avoid classifying pure integers as dates
  // ISO YYYY-MM-DD or YYYY-MM-DDTHH:mm...
  if (/^\d{4}-\d{2}-\d{2}([T\s]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(s)) {
    const parsed = Date.parse(s);
    return Number.isNaN(parsed) ? null : 'ISO-8601 (YYYY-MM-DD)';
  }
  // Slash MM/DD/YYYY or DD/MM/YYYY
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}(\s+\d{1,2}:\d{2}(:\d{2})?(\s?[APap][Mm])?)?$/.test(s)) {
    const parsed = Date.parse(s);
    return Number.isNaN(parsed) ? null : 'Slash Date (MM/DD/YYYY)';
  }
  // Dash DD-MM-YYYY
  if (/^\d{1,2}-\d{1,2}-\d{2,4}$/.test(s)) {
    return 'Dash Date (DD-MM-YYYY)';
  }
  // Named month e.g. Jan 12, 2024 or 12 Jan 2024
  if (/^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}$/.test(s) || /^\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}$/.test(s)) {
    const parsed = Date.parse(s);
    return Number.isNaN(parsed) ? null : 'Textual Month Date';
  }
  return null;
}

function parseDateTimestamp(raw: unknown): number | null {
  if (raw instanceof Date) {
    const t = raw.getTime();
    return Number.isNaN(t) ? null : t;
  }
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  const fmt = classifyDateFormat(s);
  if (!fmt) return null;
  const t = Date.parse(s);
  if (!Number.isNaN(t)) return t;
  // Handle DD-MM-YYYY fallback
  const dashMatch = s.match(/^(\d{1,2})-(\d{1,2})-(\d{2,4})$/);
  if (dashMatch) {
    const day = Number(dashMatch[1]);
    const month = Number(dashMatch[2]) - 1;
    const year = Number(dashMatch[3].length === 2 ? `20${dashMatch[3]}` : dashMatch[3]);
    const d = new Date(year, month, day);
    return Number.isNaN(d.getTime()) ? null : d.getTime();
  }
  return null;
}

function isBooleanToken(raw: unknown): boolean {
  if (typeof raw === 'boolean') return true;
  if (typeof raw !== 'string') return false;
  const lower = raw.trim().toLowerCase();
  return lower === 'true' || lower === 'false' || lower === 'yes' || lower === 'no';
}

function computeQuantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function buildHistogram(sorted: number[], binsCount = 10): HistogramBin[] {
  if (sorted.length === 0) return [];
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  if (min === max) {
    return [{ range: `${formatCompactNumber(min)}`, min, max, count: sorted.length }];
  }
  const actualBins = Math.min(binsCount, Math.max(4, Math.ceil(Math.sqrt(sorted.length))));
  const step = (max - min) / actualBins;
  const bins: HistogramBin[] = Array.from({ length: actualBins }, (_, i) => {
    const bMin = min + i * step;
    const bMax = i === actualBins - 1 ? max : min + (i + 1) * step;
    return {
      range: `${formatCompactNumber(bMin)}–${formatCompactNumber(bMax)}`,
      min: Number(bMin.toFixed(4)),
      max: Number(bMax.toFixed(4)),
      count: 0,
    };
  });

  for (const val of sorted) {
    let idx = Math.floor((val - min) / step);
    if (idx >= actualBins) idx = actualBins - 1;
    if (idx < 0) idx = 0;
    bins[idx].count += 1;
  }
  return bins;
}

export function formatCompactNumber(val: number): string {
  if (Math.abs(val) >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (Math.abs(val) >= 10_000) return `${(val / 1_000).toFixed(1)}K`;
  if (Number.isInteger(val)) return val.toString();
  return val.toFixed(2);
}

function computePearsonCorrelation(xs: (number | null)[], ys: (number | null)[]): number {
  let n = 0;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  let sumY2 = 0;

  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const y = ys[i];
    if (x !== null && y !== null && Number.isFinite(x) && Number.isFinite(y)) {
      n++;
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumX2 += x * x;
      sumY2 += y * y;
    }
  }

  if (n < 3) return 0;
  const num = n * sumXY - sumX * sumY;
  const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  if (den === 0 || !Number.isFinite(den)) return 0;
  return Number(Math.max(-1, Math.min(1, num / den)).toFixed(3));
}

export function profileDataset(params: {
  fileName: string;
  fileType: 'csv' | 'xls' | 'xlsx';
  fileSizeBytes: number;
  headers: string[];
  rawRows: Record<string, unknown>[];
  sheetName?: string;
  availableSheets?: string[];
}): ParsedDataset {
  const { fileName, fileType, fileSizeBytes, headers, rawRows, sheetName, availableSheets } = params;
  const cleanHeaders = headers.map((h, i) => (h && h.trim() ? h.trim() : `Column_${i + 1}`));

  // Normalize rows to clean primitive values
  const rows: Record<string, string | number | boolean | null>[] = rawRows.map((row) => {
    const out: Record<string, string | number | boolean | null> = {};
    for (let idx = 0; idx < cleanHeaders.length; idx++) {
      const origKey = headers[idx];
      const cleanKey = cleanHeaders[idx];
      const val = row[origKey];
      if (isMissingValue(val)) {
        out[cleanKey] = null;
      } else if (val instanceof Date) {
        out[cleanKey] = Number.isNaN(val.getTime()) ? null : val.toISOString().split('T')[0];
      } else if (typeof val === 'number' || typeof val === 'boolean') {
        out[cleanKey] = val;
      } else {
        out[cleanKey] = String(val).trim();
      }
    }
    return out;
  });

  const rowCount = rows.length;
  const columnCount = cleanHeaders.length;

  // Duplicate full-row detection
  const seenRowHashes = new Set<string>();
  let duplicateRowCount = 0;
  for (const row of rows) {
    const key = cleanHeaders.map((h) => String(row[h] ?? '__NULL__')).join('\u0001');
    if (seenRowHashes.has(key)) {
      duplicateRowCount++;
    } else {
      seenRowHashes.add(key);
    }
  }

  const columnProfiles: ColumnProfile[] = [];
  const numericVectors = new Map<string, (number | null)[]>();
  const qualityIssues: DataQualityIssue[] = [];

  for (const colName of cleanHeaders) {
    let missingCount = 0;
    const nonNullRaw: (string | number | boolean)[] = [];
    const freqMap = new Map<string, number>();
    const caseVariants = new Map<string, Set<string>>();
    const dateFormatCounts = new Map<string, number>();

    let numericCandidateCount = 0;
    let formattedNumericCount = 0;
    let unformattedNumericCount = 0;
    let dateCandidateCount = 0;
    let booleanCandidateCount = 0;
    const numericValuesRaw: (number | null)[] = new Array(rowCount).fill(null);

    for (let r = 0; r < rowCount; r++) {
      const val = rows[r][colName];
      if (val === null || val === undefined) {
        missingCount++;
        continue;
      }
      nonNullRaw.push(val);
      const strVal = String(val);
      freqMap.set(strVal, (freqMap.get(strVal) ?? 0) + 1);

      const lowerKey = strVal.toLowerCase();
      if (!caseVariants.has(lowerKey)) caseVariants.set(lowerKey, new Set());
      caseVariants.get(lowerKey)!.add(strVal);

      if (typeof val === 'number') {
        numericCandidateCount++;
        unformattedNumericCount++;
        numericValuesRaw[r] = val;
      } else if (typeof val === 'boolean') {
        booleanCandidateCount++;
      } else {
        if (isBooleanToken(val)) {
          booleanCandidateCount++;
        }
        const numCheck = normalizeNumericString(val);
        if (numCheck.valid && numCheck.value !== null) {
          numericCandidateCount++;
          numericValuesRaw[r] = numCheck.value;
          if (numCheck.hadFormatting) formattedNumericCount++;
          else unformattedNumericCount++;
        } else {
          const dFmt = classifyDateFormat(val);
          if (dFmt) {
            dateCandidateCount++;
            dateFormatCounts.set(dFmt, (dateFormatCounts.get(dFmt) ?? 0) + 1);
          }
        }
      }
    }

    const nonNullCount = nonNullRaw.length;
    const uniqueCount = freqMap.size;
    const missingPercentage = rowCount > 0 ? Number(((missingCount / rowCount) * 100).toFixed(2)) : 0;
    const isConstant = nonNullCount > 0 && uniqueCount <= 1;

    // Determine column data type
    let detectedType: ColumnDataType = 'text';
    const inconsistencyNotes: string[] = [];
    let inconsistentFormatCount = 0;

    if (nonNullCount === 0) {
      detectedType = 'text';
      inconsistencyNotes.push('Column contains 100% missing values.');
    } else if (booleanCandidateCount / nonNullCount >= 0.9 && uniqueCount <= 4) {
      detectedType = 'boolean';
      if (booleanCandidateCount < nonNullCount) {
        inconsistentFormatCount += nonNullCount - booleanCandidateCount;
        inconsistencyNotes.push(`${nonNullCount - booleanCandidateCount} non-boolean entries in boolean column.`);
      }
    } else if (dateCandidateCount / nonNullCount >= 0.75) {
      detectedType = 'date_time';
      if (dateCandidateCount < nonNullCount) {
        inconsistentFormatCount += nonNullCount - dateCandidateCount;
        inconsistencyNotes.push(`${nonNullCount - dateCandidateCount} invalid or unparseable date values.`);
      }
      if (dateFormatCounts.size > 1) {
        inconsistentFormatCount += Math.min(...Array.from(dateFormatCounts.values()));
        inconsistencyNotes.push(`Mixed date formats detected (${Array.from(dateFormatCounts.keys()).join(', ')}).`);
      }
    } else if (numericCandidateCount / nonNullCount >= 0.75) {
      detectedType = 'numerical';
      if (numericCandidateCount < nonNullCount) {
        inconsistentFormatCount += nonNullCount - numericCandidateCount;
        inconsistencyNotes.push(`${nonNullCount - numericCandidateCount} non-numeric string entries inside numeric column.`);
      }
      if (formattedNumericCount > 0 && unformattedNumericCount > 0) {
        inconsistentFormatCount += Math.min(formattedNumericCount, unformattedNumericCount);
        inconsistencyNotes.push('Mixed formatted numbers (currency/commas/%) and plain numbers.');
      }
    } else {
      // Distinguish categorical vs text
      const avgLength =
        nonNullRaw.reduce<number>((acc, v) => acc + String(v).length, 0) / Math.max(1, nonNullCount);
      const uniqueRatio = uniqueCount / nonNullCount;
      if (uniqueCount <= 30 || (uniqueRatio <= 0.25 && avgLength <= 40)) {
        detectedType = 'categorical';
      } else {
        detectedType = 'text';
      }

      // Check casing inconsistencies in categorical columns
      if (detectedType === 'categorical') {
        let caseConflictGroups = 0;
        for (const variants of caseVariants.values()) {
          if (variants.size > 1) caseConflictGroups++;
        }
        if (caseConflictGroups > 0) {
          inconsistentFormatCount += caseConflictGroups;
          inconsistencyNotes.push(`${caseConflictGroups} category value(s) have inconsistent letter casing.`);
        }
      }
    }

    const lowerCol = colName.toLowerCase();
    const isPotentialId =
      nonNullCount > 10 &&
      uniqueCount === nonNullCount &&
      (/(^id$|_id$|^uuid|^code$|^sku$|identifier|account_no|order_id|customer_id)/.test(lowerCol) ||
        detectedType === 'text');

    // Compute numerical statistics if numerical
    let mean: number | null = null;
    let median: number | null = null;
    let stdDev: number | null = null;
    let min: number | null = null;
    let max: number | null = null;
    let q1: number | null = null;
    let q3: number | null = null;
    let outlierCount = 0;
    let outlierLowerBound: number | null = null;
    let outlierUpperBound: number | null = null;
    let histogram: HistogramBin[] = [];

    if (detectedType === 'numerical') {
      const validNums = numericValuesRaw.filter((v): v is number => v !== null && Number.isFinite(v));
      numericVectors.set(colName, numericValuesRaw);
      if (validNums.length > 0) {
        const sorted = [...validNums].sort((a, b) => a - b);
        min = Number(sorted[0].toFixed(4));
        max = Number(sorted[sorted.length - 1].toFixed(4));
        const sum = validNums.reduce((a, b) => a + b, 0);
        const meanVal = sum / validNums.length;
        mean = Number(meanVal.toFixed(4));
        median = Number(computeQuantile(sorted, 0.5).toFixed(4));
        q1 = Number(computeQuantile(sorted, 0.25).toFixed(4));
        q3 = Number(computeQuantile(sorted, 0.75).toFixed(4));

        if (validNums.length > 1) {
          const variance =
            validNums.reduce((acc, val) => acc + (val - meanVal) ** 2, 0) / (validNums.length - 1);
          stdDev = Number(Math.sqrt(variance).toFixed(4));
        } else {
          stdDev = 0;
        }

        const iqr = q3 - q1;
        if (iqr > 0) {
          const lb = q1 - 1.5 * iqr;
          const ub = q3 + 1.5 * iqr;
          outlierLowerBound = Number(lb.toFixed(4));
          outlierUpperBound = Number(ub.toFixed(4));
          outlierCount = validNums.filter((v) => v < lb || v > ub).length;
        }
        histogram = buildHistogram(sorted, 10);
      }
    }

    // Frequency stats
    const sortedFreq = Array.from(freqMap.entries()).sort((a, b) => b[1] - a[1]);
    const mostFrequentValue = sortedFreq.length > 0 ? sortedFreq[0][0] : null;
    const mostFrequentCount = sortedFreq.length > 0 ? sortedFreq[0][1] : null;
    const topCategories: CategoryFrequency[] = sortedFreq.slice(0, 10).map(([value, count]) => ({
      value,
      count,
      percentage: nonNullCount > 0 ? Number(((count / nonNullCount) * 100).toFixed(1)) : 0,
    }));

    // Date range
    let minDate: string | null = null;
    let maxDate: string | null = null;
    if (detectedType === 'date_time') {
      const timestamps = nonNullRaw
        .map((v) => parseDateTimestamp(v))
        .filter((t): t is number => t !== null)
        .sort((a, b) => a - b);
      if (timestamps.length > 0) {
        minDate = new Date(timestamps[0]).toISOString().split('T')[0];
        maxDate = new Date(timestamps[timestamps.length - 1]).toISOString().split('T')[0];
      }
    }

    // Collect column-level data quality issues
    if (missingPercentage >= 30) {
      qualityIssues.push({
        severity: 'high',
        category: 'High Missingness',
        column: colName,
        description: `${missingPercentage}% of values (${missingCount}/${rowCount}) are missing.`,
      });
    } else if (missingPercentage > 0) {
      qualityIssues.push({
        severity: 'low',
        category: 'Missing Values',
        column: colName,
        description: `${missingCount} missing value(s) (${missingPercentage}%).`,
      });
    }

    if (isConstant) {
      qualityIssues.push({
        severity: 'medium',
        category: 'Constant Column',
        column: colName,
        description: `Column has zero variance (only 1 unique non-null value) and carries no predictive signal.`,
      });
    }

    if (inconsistentFormatCount > 0) {
      qualityIssues.push({
        severity: 'medium',
        category: 'Inconsistent Formats',
        column: colName,
        description: inconsistencyNotes.join(' '),
      });
    }

    if (outlierCount > 0 && nonNullCount > 0 && outlierCount / nonNullCount > 0.05) {
      qualityIssues.push({
        severity: 'medium',
        category: 'Statistical Outliers',
        column: colName,
        description: `${outlierCount} IQR outliers detected (${((outlierCount / nonNullCount) * 100).toFixed(1)}% of non-null rows).`,
      });
    }

    columnProfiles.push({
      name: colName,
      detectedType,
      totalCount: rowCount,
      nonNullCount,
      missingCount,
      missingPercentage,
      uniqueCount,
      isConstant,
      isPotentialId,
      inconsistentFormatCount,
      inconsistencyNotes,
      mean,
      median,
      stdDev,
      min,
      max,
      q1,
      q3,
      outlierCount,
      outlierLowerBound,
      outlierUpperBound,
      histogram,
      mostFrequentValue,
      mostFrequentCount,
      topCategories,
      minDate,
      maxDate,
    });
  }

  // Dataset-level summaries
  const totalCells = rowCount * columnCount;
  const totalMissingCells = columnProfiles.reduce((acc, c) => acc + c.missingCount, 0);
  const overallMissingPercentage =
    totalCells > 0 ? Number(((totalMissingCells / totalCells) * 100).toFixed(2)) : 0;
  const duplicatePercentage =
    rowCount > 0 ? Number(((duplicateRowCount / rowCount) * 100).toFixed(2)) : 0;

  if (duplicateRowCount > 0) {
    qualityIssues.unshift({
      severity: duplicatePercentage > 5 ? 'high' : 'medium',
      category: 'Duplicate Records',
      description: `${duplicateRowCount} exact duplicate rows detected (${duplicatePercentage}% of dataset).`,
    });
  }

  const numericalColumns = columnProfiles.filter((c) => c.detectedType === 'numerical').map((c) => c.name);
  const categoricalColumns = columnProfiles.filter((c) => c.detectedType === 'categorical').map((c) => c.name);
  const dateTimeColumns = columnProfiles.filter((c) => c.detectedType === 'date_time').map((c) => c.name);
  const textColumns = columnProfiles.filter((c) => c.detectedType === 'text').map((c) => c.name);
  const booleanColumns = columnProfiles.filter((c) => c.detectedType === 'boolean').map((c) => c.name);
  const constantColumns = columnProfiles.filter((c) => c.isConstant).map((c) => c.name);

  const dataTypeDistribution = [
    { type: 'Numerical', count: numericalColumns.length },
    { type: 'Categorical', count: categoricalColumns.length },
    { type: 'Date / Time', count: dateTimeColumns.length },
    { type: 'Text', count: textColumns.length },
    { type: 'Boolean', count: booleanColumns.length },
  ]
    .filter((d) => d.count > 0)
    .map((d) => ({
      ...d,
      percentage: columnCount > 0 ? Number(((d.count / columnCount) * 100).toFixed(1)) : 0,
    }));

  // Correlation matrix across up to 10 non-constant numerical columns
  const corrCols = columnProfiles
    .filter((c) => c.detectedType === 'numerical' && !c.isConstant && !c.isPotentialId)
    .slice(0, 10)
    .map((c) => c.name);

  const matrix: number[][] = corrCols.map(() => new Array(corrCols.length).fill(1));
  const strongestPairs: CorrelationPair[] = [];

  for (let i = 0; i < corrCols.length; i++) {
    for (let j = i + 1; j < corrCols.length; j++) {
      const vecA = numericVectors.get(corrCols[i]) ?? [];
      const vecB = numericVectors.get(corrCols[j]) ?? [];
      const r = computePearsonCorrelation(vecA, vecB);
      matrix[i][j] = r;
      matrix[j][i] = r;
      strongestPairs.push({ colA: corrCols[i], colB: corrCols[j], r });
    }
  }
  strongestPairs.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

  const correlationMatrix: CorrelationMatrix = {
    columns: corrCols,
    matrix,
    strongestPairs: strongestPairs.slice(0, 8),
  };

  // Outlier summary
  const columnsWithOutliers = columnProfiles
    .filter((c) => c.outlierCount > 0 && c.outlierLowerBound !== null && c.outlierUpperBound !== null)
    .map((c) => ({
      column: c.name,
      count: c.outlierCount,
      percentage: c.nonNullCount > 0 ? Number(((c.outlierCount / c.nonNullCount) * 100).toFixed(2)) : 0,
      lowerBound: c.outlierLowerBound!,
      upperBound: c.outlierUpperBound!,
    }));
  const totalOutlierCells = columnsWithOutliers.reduce((acc, c) => acc + c.count, 0);

  // Transparent Data Quality Score (0 - 100)
  const missingRatio = totalCells > 0 ? totalMissingCells / totalCells : 0;
  const dupRatio = rowCount > 0 ? duplicateRowCount / rowCount : 0;
  const colsWithInconsistency = columnProfiles.filter((c) => c.inconsistentFormatCount > 0).length;
  const inconsistentRatio = columnCount > 0 ? colsWithInconsistency / columnCount : 0;
  const constantRatio = columnCount > 0 ? constantColumns.length / columnCount : 0;
  const outlierRatio =
    numericalColumns.length > 0 && rowCount > 0
      ? Math.min(1, totalOutlierCells / (numericalColumns.length * rowCount))
      : 0;

  const completenessScore = Number((40 * (1 - missingRatio)).toFixed(1));
  const uniquenessScore = Number((20 * (1 - dupRatio)).toFixed(1));
  const consistencyScore = Number((20 * (1 - inconsistentRatio)).toFixed(1));
  const validityScore = Number(
    Math.max(0, 20 * (1 - constantRatio * 0.6 - outlierRatio * 0.4)).toFixed(1)
  );
  const overallScore = Number(
    Math.min(100, Math.max(0, completenessScore + uniquenessScore + consistencyScore + validityScore)).toFixed(1)
  );

  const formulaExplanation =
    `Quality Score = Completeness (40 × ${(1 - missingRatio).toFixed(3)} = ${completenessScore}) + ` +
    `Uniqueness (20 × ${(1 - dupRatio).toFixed(3)} = ${uniquenessScore}) + ` +
    `Consistency (20 × ${(1 - inconsistentRatio).toFixed(3)} = ${consistencyScore}) + ` +
    `Feature Validity (${validityScore}) = ${overallScore}/100`;

  const deterministicPreprocessingFlags: string[] = [];
  if (totalMissingCells > 0) {
    deterministicPreprocessingFlags.push(
      `Impute or drop missing values across ${columnProfiles.filter((c) => c.missingCount > 0).length} column(s) (${overallMissingPercentage}% total missing cells).`
    );
  }
  if (duplicateRowCount > 0) {
    deterministicPreprocessingFlags.push(`Deduplicate ${duplicateRowCount} exact duplicate row(s).`);
  }
  if (constantColumns.length > 0) {
    deterministicPreprocessingFlags.push(`Drop ${constantColumns.length} zero-variance constant column(s): ${constantColumns.join(', ')}.`);
  }
  if (colsWithInconsistency > 0) {
    deterministicPreprocessingFlags.push(`Standardize inconsistent formatting or letter casing in ${colsWithInconsistency} column(s).`);
  }
  if (columnsWithOutliers.length > 0) {
    deterministicPreprocessingFlags.push(
      `Evaluate IQR outliers across ${columnsWithOutliers.length} numerical column(s) (consider winsorization or robust scaling).`
    );
  }
  if (categoricalColumns.length > 0) {
    deterministicPreprocessingFlags.push(
      `Encode ${categoricalColumns.length} categorical feature(s) (One-Hot, Target, or Ordinal encoding depending on cardinality and model family).`
    );
  }
  if (dateTimeColumns.length > 0) {
    deterministicPreprocessingFlags.push(
      `Parse and engineer calendar features (year, month, day-of-week, lag/rolling terms) from ${dateTimeColumns.join(', ')}.`
    );
  }

  const profile: DatasetProfile = {
    fileName,
    fileType,
    fileSizeBytes,
    sheetName,
    availableSheets,
    rowCount,
    columnCount,
    totalCells,
    totalMissingCells,
    overallMissingPercentage,
    duplicateRowCount,
    duplicatePercentage,
    constantColumns,
    numericalColumns,
    categoricalColumns,
    dateTimeColumns,
    textColumns,
    booleanColumns,
    dataTypeDistribution,
    columns: columnProfiles,
    qualityBreakdown: {
      overallScore,
      completenessScore,
      uniquenessScore,
      consistencyScore,
      validityScore,
      formulaExplanation,
    },
    qualityIssues,
    outlierSummary: {
      totalOutlierCells,
      columnsWithOutliers,
    },
    correlationMatrix,
    deterministicPreprocessingFlags,
  };

  return {
    fileName,
    fileType,
    fileSizeBytes,
    sheetName,
    availableSheets,
    headers: cleanHeaders,
    rows,
    profile,
  };
}

export async function parseUploadedFile(
  file: File,
  requestedSheetName?: string
): Promise<ParsedDataset> {
  if (!file) {
    throw new Error('No file was provided.');
  }
  if (file.size === 0) {
    throw new Error('The uploaded file is empty (0 bytes).');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds the 25 MB upload limit. Please upload a dataset under 25 MB.');
  }

  const lowerName = file.name.toLowerCase();
  const ext = lowerName.endsWith('.csv')
    ? 'csv'
    : lowerName.endsWith('.xlsx')
    ? 'xlsx'
    : lowerName.endsWith('.xls')
    ? 'xls'
    : null;

  if (!ext) {
    throw new Error('Unsupported file format. Please upload a .csv, .xls, or .xlsx file.');
  }

  if (ext === 'csv') {
    const text = await file.text();
    if (!text.trim()) {
      throw new Error('The CSV file contains no readable content.');
    }

    return new Promise<ParsedDataset>((resolve, reject) => {
      Papa.parse<Record<string, unknown>>(text, {
        header: true,
        skipEmptyLines: 'greedy',
        dynamicTyping: false,
        complete: (results) => {
          const fields = results.meta.fields ?? [];
          if (fields.length === 0) {
            reject(new Error('No column headers were detected in the CSV file.'));
            return;
          }
          if (!results.data || results.data.length === 0) {
            reject(new Error('The CSV file contains headers but zero data rows.'));
            return;
          }
          try {
            resolve(
              profileDataset({
                fileName: file.name,
                fileType: 'csv',
                fileSizeBytes: file.size,
                headers: fields,
                rawRows: results.data,
              })
            );
          } catch (err) {
            reject(err instanceof Error ? err : new Error('Failed to profile CSV dataset.'));
          }
        },
        error: (err: Error) => {
          reject(new Error(`CSV parsing failed: ${err.message}`));
        },
      });
    });
  }

  // Excel (.xls / .xlsx)
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetNames = workbook.SheetNames;
  if (!sheetNames || sheetNames.length === 0) {
    throw new Error('The Excel workbook contains no worksheets.');
  }

  const targetSheet =
    requestedSheetName && sheetNames.includes(requestedSheetName) ? requestedSheetName : sheetNames[0];
  const worksheet = workbook.Sheets[targetSheet];
  if (!worksheet) {
    throw new Error(`Worksheet "${targetSheet}" could not be read.`);
  }

  const rawArray = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: null,
    raw: true,
  });

  if (!rawArray || rawArray.length === 0) {
    throw new Error(`Worksheet "${targetSheet}" contains zero data rows.`);
  }

  // Collect ordered union of all column keys across rows
  const headerSet = new Set<string>();
  for (const row of rawArray) {
    for (const key of Object.keys(row)) {
      if (!key.startsWith('__EMPTY') || row[key] !== null) {
        headerSet.add(key);
      }
    }
  }
  const headers = Array.from(headerSet);
  if (headers.length === 0) {
    throw new Error(`Worksheet "${targetSheet}" has no valid column headers.`);
  }

  return profileDataset({
    fileName: file.name,
    fileType: ext,
    fileSizeBytes: file.size,
    headers,
    rawRows: rawArray,
    sheetName: targetSheet,
    availableSheets: sheetNames,
  });
}
