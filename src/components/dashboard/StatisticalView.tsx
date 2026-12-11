import React from 'react';
import { Activity, Loader2, RotateCcw, Sigma, Sparkles } from 'lucide-react';
import type { DatasetProfile, GeminiAnalysisResult } from '../../types/analytics';

interface StatisticalViewProps {
  profile: DatasetProfile | null;
  aiResult: GeminiAnalysisResult | null;
  aiLoading: boolean;
  aiError: string | null;
  onRunAiAnalysis: () => void;
  onGoToUpload: () => void;
}

export function StatisticalView({
  profile,
  aiResult,
  aiLoading,
  aiError,
  onRunAiAnalysis,
  onGoToUpload,
}: StatisticalViewProps) {
  if (!profile) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
        <Sigma className="w-10 h-10 text-blue-400 mx-auto mb-3" />
        <h2 className="font-display text-lg font-semibold text-white">No Dataset Loaded</h2>
        <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
          Upload a dataset to compute Pearson &amp; Spearman correlations and receive tailored statistical test recommendations.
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
          <h1 className="font-display text-2xl font-bold text-white">Statistical Analysis</h1>
          <p className="text-xs text-slate-400 mt-1">
            Computed bivariate correlations alongside Gemini-recommended statistical tests for {profile.overview.fileName}.
          </p>
        </div>

        <button
          type="button"
          disabled={aiLoading}
          onClick={onRunAiAnalysis}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white text-xs font-semibold cursor-pointer self-start"
        >
          {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {aiResult ? 'Refresh Statistical Plan' : 'Generate Statistical Plan'}
        </button>
      </div>

      {/* Computed Correlation Pairs Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Activity className="w-4 h-4 text-blue-400" />
            <h2 className="font-display text-sm font-semibold text-white">
              Computed Top Numerical Correlations (Pearson r &amp; Spearman ρ)
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono-tabular">
            {profile.correlations.length} pairs evaluated
          </span>
        </div>

        {profile.correlations.length === 0 ? (
          <div className="p-6 text-xs text-slate-400">
            Fewer than two continuous numerical columns were found in this dataset; categorical association tests are recommended below.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 text-slate-300">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Feature A</th>
                  <th className="py-2.5 px-4 font-semibold">Feature B</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Pearson r</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Spearman ρ</th>
                  <th className="py-2.5 px-4 font-semibold">Relationship Strength</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {profile.correlations.slice(0, 15).map((pair) => {
                  const absR = Math.abs(pair.pearsonR);
                  const strength =
                    absR >= 0.7 ? 'Strong' : absR >= 0.4 ? 'Moderate' : absR >= 0.2 ? 'Weak' : 'Negligible';
                  return (
                    <tr key={`${pair.colA}-${pair.colB}`} className="hover:bg-slate-800/30">
                      <td className="py-2.5 px-4 font-mono-tabular text-white">{pair.colA}</td>
                      <td className="py-2.5 px-4 font-mono-tabular text-white">{pair.colB}</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular text-blue-300">
                        {pair.pearsonR.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular text-indigo-300">
                        {pair.spearmanRho.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-4 text-slate-300">
                        {strength} {pair.pearsonR >= 0 ? 'positive' : 'negative'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Gemini Statistical Techniques */}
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
          <p className="text-sm text-slate-300">Synthesizing statistical hypothesis tests and assumptions...</p>
        </div>
      )}

      {!aiLoading && aiResult && (
        <div className="grid md:grid-cols-2 gap-6">
          {aiResult.statisticalAnalysis.map((stat, idx) => (
            <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-base font-bold text-white">{stat.techniqueName}</h3>
              </div>
              <p className="text-xs text-blue-300 font-mono-tabular">
                Columns: {stat.relevantColumns.join(', ')}
              </p>
              <div className="space-y-2 text-xs text-slate-300 leading-relaxed pt-1">
                <p>
                  <span className="font-semibold text-white">Purpose: </span>
                  {stat.purpose}
                </p>
                <p>
                  <span className="font-semibold text-white">Why Appropriate: </span>
                  {stat.whyAppropriate}
                </p>
                <p>
                  <span className="font-semibold text-white">Potential Findings: </span>
                  {stat.potentialFindings}
                </p>
                <p>
                  <span className="font-semibold text-white">Business Interpretation: </span>
                  {stat.businessInterpretation}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-800 text-xs">
                <p className="font-semibold text-slate-200 mb-1">Statistical Assumptions</p>
                <ul className="list-disc pl-4 text-slate-400 space-y-0.5">
                  {stat.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
