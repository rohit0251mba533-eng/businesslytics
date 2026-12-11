export type FileFormat = 'csv' | 'xlsx' | 'xls';

export type ColumnInferredType =
  | 'integer'
  | 'float'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'categorical'
  | 'text'
  | 'identifier'
  | 'constant'
  | 'mixed';

export type ColumnSemanticType =
  | 'currency'
  | 'percentage'
  | 'area_sqft'
  | 'price_metric'
  | 'count_quantity'
  | 'continuous_measure'
  | 'categorical_nominal'
  | 'categorical_ordinal'
  | 'binary_flag'
  | 'temporal_date'
  | 'temporal_datetime'
  | 'unique_identifier'
  | 'free_text'
  | 'constant_value'
  | 'mixed_untyped';

export interface ParsedDataset {
  fileName: string;
  fileFormat: FileFormat;
  fileSizeBytes: number;
  sheetNames: string[];
  selectedSheet: string;
  headers: string[];
  duplicateHeaders: string[];
  emptyRowsRemoved: number;
  rows: Record<string, unknown>[];
  totalRowsInFile: number;
  rowLimitApplied: number;
  rowLimitReached: boolean;
  isSampleDataset?: boolean;
}

export interface HistogramBin {
  bin: string;
  count: number;
}

export interface CategoryFrequency {
  value: string;
  count: number;
  pct: number;
}

export interface ColumnProfile {
  name: string;
  index: number;
  inferredType: ColumnInferredType;
  semanticType: ColumnSemanticType;
  totalValues: number;
  nonNullCount: number;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  cardinalityRatio: number;
  cardinalityLevel: 'constant' | 'low' | 'medium' | 'high' | 'unique';
  // Numerical fields (undefined for non-numerical)
  mean?: number;
  median?: number;
  mode?: string;
  stdDev?: number;
  min?: number;
  max?: number;
  q1?: number;
  q3?: number;
  iqr?: number;
  outlierCount?: number;
  outlierPct?: number;
  zeroCount?: number;
  negativeCount?: number;
  histogram?: HistogramBin[];
  // Categorical / Boolean
  topCategories?: CategoryFrequency[];
  inconsistentCasingExamples?: string[];
  // Temporal
  minDate?: string;
  maxDate?: string;
  invalidDateCount?: number;
  temporalSpanDays?: number;
  // Text
  avgLength?: number;
  maxLength?: number;
  // Mixed
  mixedTypeBreakdown?: string;
  // Modeling roles
  isPotentialIdentifier: boolean;
  identifierReason?: string;
  targetSuitability: 'high' | 'moderate' | 'low' | 'unsuitable';
  targetSuitabilityReason: string;
  leakageRisk: 'none' | 'potential' | 'high';
  leakageReason?: string;
}

export interface DataQualityIssue {
  id: string;
  severity: 'high' | 'medium' | 'low';
  category: string;
  column?: string;
  title: string;
  description: string;
  metricValue?: string;
}

export interface PreprocessingStep {
  id: string;
  column: string;
  technique: string;
  priority: 'required' | 'recommended' | 'optional';
  rationale: string;
}

export interface CorrelationPair {
  colA: string;
  colB: string;
  pearsonR: number;
  spearmanRho: number;
}

export interface DatasetOverview {
  fileName: string;
  fileFormat: FileFormat;
  fileSizeBytes: number;
  estimatedMemoryBytes: number;
  rowCount: number;
  columnCount: number;
  totalCells: number;
  missingCells: number;
  completenessPct: number;
  duplicateRows: number;
  duplicateHeaders: string[];
  emptyRowsRemoved: number;
  numericalColumns: number;
  categoricalColumns: number;
  dateColumns: number;
  textColumns: number;
  booleanColumns: number;
  identifierColumns: number;
  constantColumns: number;
  mixedColumns: number;
}

export interface HeuristicObjective {
  taskType: string;
  suggestedTitle: string;
  candidateTarget: string | null;
  candidateInputs: string[];
  rationale: string;
}

export interface DatasetProfile {
  overview: DatasetOverview;
  columns: ColumnProfile[];
  qualityIssues: DataQualityIssue[];
  preprocessing: PreprocessingStep[];
  correlations: CorrelationPair[];
  correlationMatrix: {
    columns: string[];
    matrix: number[][];
  };
  heuristicObjectives: HeuristicObjective[];
}

export type SuitabilityLabel =
  | 'Highly suitable'
  | 'Moderately suitable'
  | 'Conditional'
  | 'Not recommended';

export interface RankedAlgorithm {
  rank: number;
  algorithmName: string;
  suitabilityLabel: SuitabilityLabel;
  suitabilityScore: number;
  justification: string;
  advantages: string[];
  disadvantages: string[];
  preprocessingRequirements: string[];
  evaluationMetrics: string[];
  computationalComplexity: string;
  assumptions: string[];
  limitations: string[];
}

export interface AnalyticalObjectiveRecommendation {
  id: string;
  objectiveName: string;
  analyticalTaskType: string;
  businessProblem: string;
  businessQuestion: string;
  potentialTargetVariable: string | null;
  potentialInputVariables: string[];
  leakageWarnings: string[];
  suitabilityRationale: string;
  requiredAssumptions: string[];
  dataLimitations: string[];
  bestAlgorithm: string;
  whyBestOutperformsAlternatives: string;
  rankedAlgorithms: RankedAlgorithm[];
}

export interface StatisticalTechniqueRecommendation {
  techniqueName: string;
  purpose: string;
  relevantColumns: string[];
  whyAppropriate: string;
  assumptions: string[];
  potentialFindings: string;
  businessInterpretation: string;
}

export interface BusinessInsightOpportunity {
  opportunityTitle: string;
  businessProblem: string;
  proposedAnalysis: string;
  relevantDepartment: string;
  potentialApplications: string[];
  expectedBenefits: string;
  decisionsSupported: string[];
  risks: string[];
  assumptions: string[];
  limitations: string[];
  evidenceStatus: string;
}

export interface GeminiAnalysisResult {
  datasetDomainSummary: string;
  samplingDisclosure: string;
  objectives: AnalyticalObjectiveRecommendation[];
  statisticalAnalysis: StatisticalTechniqueRecommendation[];
  businessInsights: BusinessInsightOpportunity[];
}

export interface UserObjectiveOverrides {
  preferredObjectiveType?: string;
  selectedTargetColumn?: string | null;
  selectedInputColumns?: string[];
  businessGoalNote?: string;
}

export interface UserProfileDoc {
  uid: string;
  name: string;
  email: string;
  organization?: string;
  roleTitle?: string;
  defaultMaxFileMb?: number;
  defaultAiSampleRows?: number;
  geminiConsentGiven: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedAnalysisDoc {
  id: string;
  userId: string;
  datasetName: string;
  fileFormat: FileFormat;
  rowCount: number;
  columnCount: number;
  completenessPct: number;
  selectedObjective?: string;
  selectedTarget?: string;
  profileSummary: {
    overview: DatasetOverview;
    columns: Omit<ColumnProfile, 'histogram'>[];
    qualityIssues: DataQualityIssue[];
    preprocessing: PreprocessingStep[];
    correlationMatrix: { columns: string[]; matrix: number[][] };
  };
  recommendations: {
    datasetDomainSummary: string;
    samplingDisclosure: string;
    objectives: AnalyticalObjectiveRecommendation[];
  };
  statisticalAnalysis?: {
    items: StatisticalTechniqueRecommendation[];
  };
  businessInsights: {
    items: BusinessInsightOpportunity[];
  };
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtIso?: string;
}

export type DashboardSection =
  | 'dashboard'
  | 'upload'
  | 'profiling'
  | 'recommendations'
  | 'statistical'
  | 'insights'
  | 'reports'
  | 'history'
  | 'profile'
  | 'settings';
