import React from 'react';
import { Briefcase, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import type { DatasetProfile, GeminiAnalysisResult } from '../../types/analytics';

interface InsightsViewProps {
  profile: DatasetProfile | null;
  aiResult: GeminiAnalysisResult | null;
  aiLoading: boolean;
  aiError: string | null;
  onRunAiAnalysis: () => void;
  onGoToUpload: () => void;
}

export function InsightsView({
  profile,
  aiResult,
  aiLoading,
  aiError,
  onRunAiAnalysis,
  onGoToUpload,
}: InsightsViewProps) {
  if (!profile) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
        <Briefcase className="w-10 h-10 text-blue-400 mx-auto mb-3" />
        <h2 className="font-display text-lg font-semibold text-white">No Dataset Loaded</h2>
        <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
          Upload a dataset to generate tailored real estate and business decision insights.
        </p>
        <button
          type="button"
          onClick={onGoToUpload}
          className="mt-5 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
        >
          Upload Dataset
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Business Insights</h1>
          <p className="text-xs text-slate-400 mt-1">
            Strategic opportunities derived from {profile.overview.fileName}, distinguishing potential modeling outcomes from proven results.
          </p>
        </div>

        <button
          type="button"
          disabled={aiLoading}
          onClick={onRunAiAnalysis}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white text-xs font-semibold cursor-pointer self-start"
        >
          {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {aiResult ? 'Refresh Insights' : 'Generate Business Insights'}
        </button>
      </div>

      {aiError && (
        <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-800 flex items-center justify-between gap-4 text-sm text-rose-200">
          <span>{aiError}</span>
          <button
            type="button"
            onClick={onRunAiAnalysis}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {aiLoading && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">
          <Loader2 className="w-7 h-7 text-blue-400 animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-300">Translating statistical structure into business decision opportunities...</p>
        </div>
      )}

      {!aiLoading && !aiError && !aiResult && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">
          <p className="text-sm text-slate-300">Run Gemini AI Advisor to generate department-specific business insights for this dataset.</p>
        </div>
      )}

      {!aiLoading && aiResult && (
        <div className="space-y-5">
          {aiResult.businessInsights.map((insight, idx) => (
            <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-800">
                <div>
                  <p className="text-xs font-semibold text-indigo-400">
                    {insight.relevantDepartment} · {insight.evidenceStatus}
                  </p>
                  <h2 className="font-display text-lg font-bold text-white mt-1">{insight.opportunityTitle}</h2>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-3">
                  <div>
                    <p className="font-semibold text-slate-200 mb-1">Business Problem</p>
                    <p className="text-slate-300 leading-relaxed">{insight.businessProblem}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-200 mb-1">Proposed Analysis</p>
                    <p className="text-slate-300 leading-relaxed">{insight.proposedAnalysis}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-200 mb-1">Expected Benefits (Potential)</p>
                    <p className="text-emerald-300/90 leading-relaxed">{insight.expectedBenefits}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="font-semibold text-slate-200 mb-1">Decisions Supported</p>
                    <ul className="list-disc pl-4 text-slate-300 space-y-0.5">
                      {insight.decisionsSupported.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-200 mb-1">Potential Applications</p>
                    <ul className="list-disc pl-4 text-slate-300 space-y-0.5">
                      {insight.potentialApplications.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <p className="font-semibold text-amber-300 mb-1">Risks &amp; Assumptions</p>
                      <ul className="list-disc pl-4 text-slate-400 space-y-0.5">
                        {[...insight.risks, ...insight.assumptions].slice(0, 4).map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-300 mb-1">Limitations</p>
                      <ul className="list-disc pl-4 text-slate-400 space-y-0.5">
                        {insight.limitations.map((l, i) => (
                          <li key={i}>{l}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
