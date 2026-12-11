import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Cpu,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  DatasetProfile,
  GeminiAnalysisResult,
  SuitabilityLabel,
  UserObjectiveOverrides,
} from '../../types/analytics';

interface RecommendationsViewProps {
  profile: DatasetProfile | null;
  aiResult: GeminiAnalysisResult | null;
  aiLoading: boolean;
  aiError: string | null;
  consentGiven: boolean;
  overrides: UserObjectiveOverrides;
  onOverridesChange: (next: UserObjectiveOverrides) => void;
  onRunAiAnalysis: (customOverrides?: UserObjectiveOverrides) => void;
  onGoToUpload: () => void;
}

const OBJECTIVE_TYPES = [
  'Auto-Detect Best Objectives',
  'Regression',
  'Classification',
  'Clustering',
  'Forecasting',
  'Anomaly Detection',
  'Dimensionality Reduction',
  'Association Rule Mining',
  'Survival Analysis',
  'Natural Language Processing',
  'Exploratory Data Analysis',
  'Causal Analysis',
];

function suitabilityColor(label: SuitabilityLabel): string {
  switch (label) {
    case 'Highly suitable':
      return '#10B981';
    case 'Moderately suitable':
      return '#3B82F6';
    case 'Conditional':
      return '#F59E0B';
    case 'Not recommended':
      return '#EF4444';
    default:
      return '#64748B';
  }
}

export function RecommendationsView({
  profile,
  aiResult,
  aiLoading,
  aiError,
  consentGiven,
  overrides,
  onOverridesChange,
  onRunAiAnalysis,
  onGoToUpload,
}: RecommendationsViewProps) {
  const [selectedObjectiveFilter, setSelectedObjectiveFilter] = useState<string>('all');
  const [expandedAlgos, setExpandedAlgos] = useState<Record<string, boolean>>({});
  const [showControls, setShowControls] = useState(false);

  const selectableColumns = useMemo(() => {
    if (!profile) return [];
    return profile.columns.filter((c) => c.inferredType !== 'constant');
  }, [profile]);

  if (!profile) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
        <Cpu className="w-10 h-10 text-blue-400 mx-auto mb-3" />
        <h2 className="font-display text-lg font-semibold text-white">No Dataset Loaded</h2>
        <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
          Upload a dataset first so Businesslytics can profile its structure and invoke Gemini for algorithm recommendations.
        </p>
        <button
          type="button"
          onClick={onGoToUpload}
          className="mt-5 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          Upload Dataset
        </button>
      </div>
    );
  }

  const filteredObjectives = (aiResult?.objectives ?? []).filter(
    (obj) => selectedObjectiveFilter === 'all' || obj.id === selectedObjectiveFilter || obj.objectiveName === selectedObjectiveFilter
  );

  const toggleInputVar = (colName: string) => {
    const current = overrides.selectedInputColumns ?? [];
    const exists = current.includes(colName);
    const next = exists ? current.filter((n) => n !== colName) : [...current, colName];
    onOverridesChange({ ...overrides, selectedInputColumns: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">AI Algorithm Recommendations</h1>
          <p className="text-xs text-slate-400 mt-1">
            Dynamic Gemini advisory grounded in {profile.overview.fileName} ({profile.overview.rowCount.toLocaleString()} rows × {profile.overview.columnCount} cols)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowControls((s) => !s)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4 text-blue-400" />
            {showControls ? 'Hide Objective Controls' : 'Customize Objective & Variables'}
          </button>

          <button
            type="button"
            disabled={aiLoading || !consentGiven}
            onClick={() => onRunAiAnalysis(overrides)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {aiResult ? 'Regenerate AI Recommendations' : 'Run Gemini Advisor'}
          </button>
        </div>
      </div>

      {/* User Manual Objective / Target / Input Variable Selector */}
      {showControls && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="obj-type-select" className="block text-xs font-medium text-slate-300 mb-1.5">
                Preferred Analytical Objective
              </label>
              <select
                id="obj-type-select"
                value={overrides.preferredObjectiveType ?? 'Auto-Detect Best Objectives'}
                onChange={(e) =>
                  onOverridesChange({
                    ...overrides,
                    preferredObjectiveType: e.target.value === 'Auto-Detect Best Objectives' ? undefined : e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-blue-500 focus:outline-none"
              >
                {OBJECTIVE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="target-col-select" className="block text-xs font-medium text-slate-300 mb-1.5">
                Target Variable (Optional — Leave Unsupervised if None)
              </label>
              <select
                id="target-col-select"
                value={overrides.selectedTargetColumn ?? ''}
                onChange={(e) =>
                  onOverridesChange({
                    ...overrides,
                    selectedTargetColumn: e.target.value === '' ? null : e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="">Auto-Evaluate / Unsupervised (No Forced Target)</option>
                {selectableColumns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.inferredType} · fit: {c.targetSuitability})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-300 mb-2">
              Input Feature Selection (Leave empty to let Gemini evaluate all non-identifier features)
            </p>
            <div className="flex flex-wrap gap-2">
              {selectableColumns
                .filter((c) => c.name !== overrides.selectedTargetColumn)
                .map((c) => {
                  const active = (overrides.selectedInputColumns ?? []).includes(c.name);
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => toggleInputVar(c.name)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono-tabular border transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
            </div>
          </div>

          <div>
            <label htmlFor="business-goal-note" className="block text-xs font-medium text-slate-300 mb-1.5">
              Business Question or Real Estate / Domain Context (Optional)
            </label>
            <input
              id="business-goal-note"
              type="text"
              value={overrides.businessGoalNote ?? ''}
              onChange={(e) => onOverridesChange({ ...overrides, businessGoalNote: e.target.value })}
              placeholder="e.g., Estimate fair market property valuation and detect overpriced listings"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={aiLoading || !consentGiven}
              onClick={() => onRunAiAnalysis(overrides)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Apply &amp; Analyze with Gemini
            </button>
          </div>
        </div>
      )}

      {/* Consent Notice if not granted */}
      {!consentGiven && (
        <div className="p-5 rounded-xl bg-amber-950/40 border border-amber-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-amber-200">
          <span>
            Please review and confirm Gemini metadata processing consent on the Upload Dataset page or in Settings before running AI analysis.
          </span>
          <button
            type="button"
            onClick={onGoToUpload}
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            Review Consent
          </button>
        </div>
      )}

      {/* AI Error Banner with Explicit Retry */}
      {aiError && (
        <div className="p-5 rounded-xl bg-rose-950/60 border border-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 text-sm text-rose-200">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-rose-100">Gemini Analysis Could Not Complete</p>
              <p className="text-xs text-rose-200/90 mt-1">{aiError}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={aiLoading}
            onClick={() => onRunAiAnalysis(overrides)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry AI Analysis
          </button>
        </div>
      )}

      {/* Loading State */}
      {aiLoading && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">
          <Loader2 className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-white">
            Evaluating Dataset Structure with Gemini
          </h3>
          <p className="text-xs text-slate-400 mt-1.5 max-w-lg mx-auto">
            Analyzing {profile.overview.columnCount} column profiles, distributions, missingness patterns, and domain semantics to rank algorithms without fixed-list constraints.
          </p>
        </div>
      )}

      {/* Empty AI State */}
      {!aiLoading && !aiError && !aiResult && consentGiven && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">
          <Sparkles className="w-8 h-8 text-blue-400 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-white">Ready for Gemini Analysis</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            Your dataset has been profiled locally. Click below to send computed metadata to the server-side Gemini advisor.
          </p>
          <button
            type="button"
            onClick={() => onRunAiAnalysis(overrides)}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Run Gemini Advisor
          </button>
        </div>
      )}

      {/* AI Results */}
      {!aiLoading && aiResult && (
        <div className="space-y-6">
          {/* Domain Overview & Disclosure */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <p className="text-xs font-semibold text-blue-400 mb-1">Gemini Analytical Assessment</p>
            <p className="text-sm text-slate-100 leading-relaxed">{aiResult.datasetDomainSummary}</p>
            <p className="text-xs text-slate-400 mt-3 pt-3 border-t border-slate-800">
              {aiResult.samplingDisclosure} · Note: Suitability scores (0–100) represent methodological appropriateness based on dataset characteristics, not measured predictive accuracy prior to model training.
            </p>
          </div>

          {/* Objective Filter Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-900 border border-slate-800 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedObjectiveFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                selectedObjectiveFilter === 'all' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              All Objectives ({aiResult.objectives.length})
            </button>
            {aiResult.objectives.map((obj) => (
              <button
                key={obj.id}
                type="button"
                onClick={() => setSelectedObjectiveFilter(obj.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedObjectiveFilter === obj.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {obj.objectiveName}
              </button>
            ))}
          </div>

          {/* Per-Objective Cards */}
          {filteredObjectives.map((obj) => {
            const chartData = obj.rankedAlgorithms.map((a) => ({
              name: a.algorithmName,
              score: a.suitabilityScore,
              label: a.suitabilityLabel,
            }));

            return (
              <div key={obj.id} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-800">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1.5">
                      <span className="text-indigo-400 font-semibold">{obj.analyticalTaskType}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Target:{' '}
                        <span className="font-mono-tabular text-slate-200">
                          {obj.potentialTargetVariable ?? 'Unsupervised / None'}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Best Fit: {obj.bestAlgorithm}</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-white">{obj.objectiveName}</h2>
                    <p className="text-sm text-slate-300 mt-1.5">{obj.businessProblem}</p>
                    <p className="text-xs text-blue-300 mt-1">Key Question: {obj.businessQuestion}</p>
                  </div>
                </div>

                {/* Metadata Grid */}
                <div className="grid md:grid-cols-2 gap-6 text-xs">
                  <div className="space-y-2">
                    <p className="font-semibold text-slate-200">Why This Objective Fits</p>
                    <p className="text-slate-400 leading-relaxed">{obj.suitabilityRationale}</p>
                    <p className="font-semibold text-slate-200 pt-2">Candidate Input Variables</p>
                    <p className="font-mono-tabular text-slate-300">
                      {obj.potentialInputVariables.length > 0 ? obj.potentialInputVariables.join(', ') : 'All non-identifier features'}
                    </p>
                    {obj.leakageWarnings.length > 0 && (
                      <div className="pt-2">
                        <p className="font-semibold text-rose-400">Leakage &amp; Guardrail Warnings</p>
                        <ul className="list-disc pl-4 text-rose-200/90 space-y-1 mt-1">
                          {obj.leakageWarnings.map((w, i) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="font-semibold text-slate-200">Why {obj.bestAlgorithm} Ranks #1</p>
                    <p className="text-slate-300 leading-relaxed">{obj.whyBestOutperformsAlternatives}</p>
                    <div className="grid sm:grid-cols-2 gap-4 pt-2">
                      <div>
                        <p className="font-semibold text-slate-200 mb-1">Required Assumptions</p>
                        <ul className="list-disc pl-4 text-slate-400 space-y-0.5">
                          {obj.requiredAssumptions.map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-200 mb-1">Data Limitations</p>
                        <ul className="list-disc pl-4 text-slate-400 space-y-0.5">
                          {obj.dataLimitations.map((l, i) => (
                            <li key={i}>{l}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Algorithm Suitability Comparison Chart */}
                <div className="pt-4 border-t border-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-semibold text-slate-200">
                      Algorithm Suitability Index Comparison (Reasoned Fit, Not Trained Accuracy)
                    </h3>
                  </div>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} layout="vertical" margin={{ left: 16, right: 24 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                        <XAxis type="number" domain={[0, 100]} stroke="#94A3B8" fontSize={11} />
                        <YAxis dataKey="name" type="category" stroke="#E2E8F0" fontSize={11} width={150} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0F172A', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                        />
                        <Bar dataKey="score" name="Suitability Score" radius={[0, 4, 4, 0]}>
                          {chartData.map((entry, i) => (
                            <Cell key={i} fill={suitabilityColor(entry.label)} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Ranked Algorithm Comparison Table + Expandable Details */}
                <div className="space-y-3 pt-2">
                  {obj.rankedAlgorithms.map((algo) => {
                    const key = `${obj.id}-${algo.algorithmName}`;
                    const isOpen = Boolean(expandedAlgos[key]);
                    return (
                      <div key={key} className="rounded-lg bg-slate-950 border border-slate-800 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setExpandedAlgos((prev) => ({ ...prev, [key]: !prev[key] }))}
                          className="w-full px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-slate-900/70 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono-tabular text-xs font-bold text-blue-400">#{algo.rank}</span>
                            <div>
                              <p className="text-sm font-semibold text-white">{algo.algorithmName}</p>
                              <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{algo.justification}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 shrink-0">
                            <div className="text-right">
                              <p
                                className="text-xs font-semibold"
                                style={{ color: suitabilityColor(algo.suitabilityLabel) }}
                              >
                                {algo.suitabilityLabel}
                              </p>
                              <p className="font-mono-tabular text-xs text-slate-400">
                                Index {algo.suitabilityScore}/100
                              </p>
                            </div>
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4 text-slate-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-4 pt-3 border-t border-slate-800/80 grid md:grid-cols-2 gap-4 text-xs">
                            <div className="space-y-2.5">
                              <div>
                                <p className="font-semibold text-slate-200 mb-1">Detailed Justification</p>
                                <p className="text-slate-300 leading-relaxed">{algo.justification}</p>
                              </div>
                              <div>
                                <p className="font-semibold text-emerald-400 mb-1">Advantages</p>
                                <ul className="list-disc pl-4 text-slate-300 space-y-0.5">
                                  {algo.advantages.map((a, idx) => (
                                    <li key={idx}>{a}</li>
                                  ))}
                                </ul>
                              </div>
                              <div>
                                <p className="font-semibold text-rose-400 mb-1">Disadvantages</p>
                                <ul className="list-disc pl-4 text-slate-300 space-y-0.5">
                                  {algo.disadvantages.map((d, idx) => (
                                    <li key={idx}>{d}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>

                            <div className="space-y-2.5">
                              <div>
                                <p className="font-semibold text-slate-200 mb-1">Preprocessing Requirements</p>
                                <p className="text-slate-300">{algo.preprocessingRequirements.join(' · ')}</p>
                              </div>
                              <div>
                                <p className="font-semibold text-slate-200 mb-1">Evaluation Metrics</p>
                                <p className="font-mono-tabular text-blue-300">{algo.evaluationMetrics.join(' · ')}</p>
                              </div>
                              <div>
                                <p className="font-semibold text-slate-200 mb-1">Computational Complexity</p>
                                <p className="text-slate-300">{algo.computationalComplexity}</p>
                              </div>
                              <div>
                                <p className="font-semibold text-slate-200 mb-1">Assumptions &amp; Limitations</p>
                                <p className="text-slate-400">
                                  Assumptions: {algo.assumptions.join('; ')}. Limitations: {algo.limitations.join('; ')}.
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
