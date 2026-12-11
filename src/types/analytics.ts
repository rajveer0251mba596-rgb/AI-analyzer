export type ColumnDataType = 'numerical' | 'categorical' | 'date_time' | 'text' | 'boolean';

export interface HistogramBin {
  range: string;
  min: number;
  max: number;
  count: number;
}

export interface CategoryFrequency {
  value: string;
  count: number;
  percentage: number;
}

export interface ColumnProfile {
  name: string;
  detectedType: ColumnDataType;
  totalCount: number;
  nonNullCount: number;
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  isConstant: boolean;
  isPotentialId: boolean;
  inconsistentFormatCount: number;
  inconsistencyNotes: string[];
  // Numerical stats (null when not numerical)
  mean: number | null;
  median: number | null;
  stdDev: number | null;
  min: number | null;
  max: number | null;
  q1: number | null;
  q3: number | null;
  outlierCount: number;
  outlierLowerBound: number | null;
  outlierUpperBound: number | null;
  histogram: HistogramBin[];
  // Categorical / frequency stats
  mostFrequentValue: string | null;
  mostFrequentCount: number | null;
  topCategories: CategoryFrequency[];
  // Date range when date_time
  minDate: string | null;
  maxDate: string | null;
}

export interface DataQualityBreakdown {
  overallScore: number;
  completenessScore: number; // out of 40
  uniquenessScore: number;   // out of 20
  consistencyScore: number;  // out of 20
  validityScore: number;     // out of 20
  formulaExplanation: string;
}

export interface DataQualityIssue {
  severity: 'high' | 'medium' | 'low';
  category: string;
  column?: string;
  description: string;
}

export interface CorrelationPair {
  colA: string;
  colB: string;
  r: number;
}

export interface CorrelationMatrix {
  columns: string[];
  matrix: number[][];
  strongestPairs: CorrelationPair[];
}

export interface DatasetProfile {
  fileName: string;
  fileType: 'csv' | 'xls' | 'xlsx';
  fileSizeBytes: number;
  sheetName?: string;
  availableSheets?: string[];
  rowCount: number;
  columnCount: number;
  totalCells: number;
  totalMissingCells: number;
  overallMissingPercentage: number;
  duplicateRowCount: number;
  duplicatePercentage: number;
  constantColumns: string[];
  numericalColumns: string[];
  categoricalColumns: string[];
  dateTimeColumns: string[];
  textColumns: string[];
  booleanColumns: string[];
  dataTypeDistribution: {
    type: string;
    count: number;
    percentage: number;
  }[];
  columns: ColumnProfile[];
  qualityBreakdown: DataQualityBreakdown;
  qualityIssues: DataQualityIssue[];
  outlierSummary: {
    totalOutlierCells: number;
    columnsWithOutliers: { column: string; count: number; percentage: number; lowerBound: number; upperBound: number }[];
  };
  correlationMatrix: CorrelationMatrix;
  deterministicPreprocessingFlags: string[];
}

export interface ParsedDataset {
  fileName: string;
  fileType: 'csv' | 'xls' | 'xlsx';
  fileSizeBytes: number;
  sheetName?: string;
  availableSheets?: string[];
  headers: string[];
  rows: Record<string, string | number | boolean | null>[];
  profile: DatasetProfile;
}

export interface RankedAlgorithm {
  name: string;
  rank: number;
  suitability: string;
  suitability_level: 'Optimal' | 'Strong' | 'Moderate' | 'Conditional';
  reason: string;
  why_matches_dataset: string;
  required_inputs: string[];
  target_variable: string | null;
  interpretability: 'High' | 'Medium' | 'Low';
  computational_complexity: 'Low' | 'Medium' | 'High';
  scalability: 'High' | 'Medium' | 'Low';
  advantages: string[];
  limitations: string[];
  preprocessing: string[];
  evaluation_metrics: string[];
  business_application: string;
}

export interface AnalyticalObjective {
  objective: string;
  task_category: 'Supervised Regression' | 'Supervised Classification' | 'Unsupervised Clustering' | 'Time-Series Forecasting' | 'Anomaly Detection' | 'Statistical & Exploratory';
  business_problem: string;
  target_variable: string | null;
  target_rationale: string;
  input_variables: string[];
  approach: string;
  justification: string;
  is_feasible: boolean;
  feasibility_note: string;
  best_algorithm: string;
  ranked_algorithms: RankedAlgorithm[];
  business_application: string;
  expected_outcomes: string[];
  limitations: string[];
}

export interface StatisticalTechnique {
  name: string;
  category: string;
  purpose: string;
  when_to_use: string;
  applicable_columns: string[];
  expected_insight: string;
}

export interface PreprocessingRecommendation {
  step: string;
  category: string;
  priority: 'Essential' | 'Recommended' | 'Optional';
  target_columns: string[];
  action: string;
  rationale: string;
}

export interface BusinessInsight {
  title: string;
  domain: string;
  finding: string;
  management_implication: string;
  action_item: string;
  expected_outcome: string;
}

export interface GeminiAnalysisReport {
  dataset_understanding: {
    summary: string;
    rows: number;
    columns: number;
    domain_guess: string;
    data_quality_observations: string[];
  };
  analytical_objectives: AnalyticalObjective[];
  statistical_techniques: StatisticalTechnique[];
  preprocessing_recommendations: PreprocessingRecommendation[];
  business_insights: BusinessInsight[];
  final_recommendation: string;
}

export interface StoredAnalysisRecord {
  id: string;
  ownerId: string;
  fileName: string;
  fileType: 'csv' | 'xls' | 'xlsx';
  fileSizeBytes: number;
  rows: number;
  columns: number;
  qualityScore: number;
  selectedObjective: string;
  businessContext?: string;
  primaryObjectiveDetected: string;
  recommendedBestAlgorithm: string;
  profileSummary: DatasetProfile;
  aiReport: GeminiAnalysisReport;
  savedSampleRows?: Record<string, string | number | boolean | null>[];
  createdAt?: unknown;
  createdAtIso: string;
}

export interface UserProfileDoc {
  uid: string;
  fullName: string;
  email: string;
  authProvider: 'google' | 'password';
  totalAnalyses: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtIso: string;
}
