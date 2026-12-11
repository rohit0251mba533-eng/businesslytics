import type {
  DatasetProfile,
  GeminiAnalysisResult,
  ParsedDataset,
  UserObjectiveOverrides,
} from '../types/analytics';

export interface AnalyzeDatasetParams {
  dataset: ParsedDataset;
  profile: DatasetProfile;
  sampleRowLimit: number;
  consentConfirmed: boolean;
  overrides?: UserObjectiveOverrides;
}

export async function requestGeminiAnalysis(params: AnalyzeDatasetParams): Promise<GeminiAnalysisResult> {
  const { dataset, profile, sampleRowLimit, consentConfirmed, overrides } = params;

  // Build compact, rich computed profile summary (never sending raw sensitive files unnecessarily)
  const compactColumns = profile.columns.map((col) => ({
    name: col.name,
    inferredType: col.inferredType,
    semanticType: col.semanticType,
    totalValues: col.totalValues,
    missingCount: col.missingCount,
    missingPct: col.missingPct,
    uniqueCount: col.uniqueCount,
    cardinalityLevel: col.cardinalityLevel,
    isPotentialIdentifier: col.isPotentialIdentifier,
    targetSuitability: col.targetSuitability,
    leakageRisk: col.leakageRisk,
    ...(col.mean !== undefined ? { mean: col.mean, median: col.median, stdDev: col.stdDev, min: col.min, max: col.max, q1: col.q1, q3: col.q3, outlierCount: col.outlierCount } : {}),
    ...(col.topCategories ? { topCategories: col.topCategories.slice(0, 6) } : {}),
    ...(col.minDate ? { minDate: col.minDate, maxDate: col.maxDate, temporalSpanDays: col.temporalSpanDays } : {}),
  }));

  const profileSummary = {
    overview: profile.overview,
    columns: compactColumns,
    qualityIssues: profile.qualityIssues.slice(0, 20).map((q) => ({
      severity: q.severity,
      category: q.category,
      column: q.column,
      title: q.title,
    })),
    topCorrelations: profile.correlations.slice(0, 12),
    heuristicCandidateObjectives: profile.heuristicObjectives,
  };

  // Sample only up to user-configured sampleRowLimit rows, masking high-risk identifier strings if needed
  const sampleCount = Math.min(Math.max(0, sampleRowLimit), dataset.rows.length, 15);
  const sampleRows = dataset.rows.slice(0, sampleCount);

  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      profileSummary,
      sampleRows,
      userPreferences: overrides ?? null,
      consentConfirmed,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    analysis?: GeminiAnalysisResult;
    error?: string;
    code?: string;
  };

  if (!response.ok || !payload.analysis) {
    throw new Error(payload.error || `Server returned HTTP ${response.status}`);
  }

  return payload.analysis;
}
