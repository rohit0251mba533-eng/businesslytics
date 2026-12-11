import React, { useState } from 'react';
import { CheckCircle2, CloudUpload, Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import {
  exportAlgorithmComparisonCsv,
  exportColumnProfilingCsv,
  exportFullPdfReport,
} from '../../utils/exportReports';
import type { DatasetProfile, GeminiAnalysisResult } from '../../types/analytics';

interface ReportsViewProps {
  profile: DatasetProfile | null;
  aiResult: GeminiAnalysisResult | null;
  onSaveToCloud: () => Promise<void>;
  savingCloud: boolean;
  savedId: string | null;
  onGoToUpload: () => void;
}

export function ReportsView({
  profile,
  aiResult,
  onSaveToCloud,
  savingCloud,
  savedId,
  onGoToUpload,
}: ReportsViewProps) {
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  if (!profile) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
        <FileText className="w-10 h-10 text-blue-400 mx-auto mb-3" />
        <h2 className="font-display text-lg font-semibold text-white">No Active Dataset Report</h2>
        <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
          Upload and profile a dataset first to export PDF advisory reports and CSV comparison tables.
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
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Reports &amp; Exports</h1>
        <p className="text-xs text-slate-400 mt-1">
          Export computed profiling metrics, ranked algorithm evaluations, and full executive PDF advisory deliverables for {profile.overview.fileName}.
        </p>
      </div>

      {downloadMsg && (
        <div className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-800 flex items-center gap-2.5 text-sm text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{downloadMsg}</span>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        {/* PDF Report */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <FileText className="w-6 h-6 text-blue-400 mb-3" />
            <h2 className="font-display text-base font-semibold text-white">Complete PDF Report</h2>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Multi-section executive deliverable covering dataset overview, all {profile.columns.length} profiled columns, quality issues, preprocessing steps{aiResult ? ', ranked algorithms, statistical techniques, and business insights' : ''}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              exportFullPdfReport(profile, aiResult);
              setDownloadMsg('Downloaded complete PDF advisory report.');
            }}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download PDF Report
          </button>
        </div>

        {/* Column Profiling CSV */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <FileSpreadsheet className="w-6 h-6 text-indigo-400 mb-3" />
            <h2 className="font-display text-base font-semibold text-white">Column Profiling CSV</h2>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Structured spreadsheet containing inferred types, semantic roles, missingness, quartiles, standard deviation, outliers, and target suitability for every column.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              exportColumnProfilingCsv(profile);
              setDownloadMsg('Downloaded column profiling CSV.');
            }}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Profiling CSV
          </button>
        </div>

        {/* Algorithm Comparison CSV */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <FileSpreadsheet className="w-6 h-6 text-emerald-400 mb-3" />
            <h2 className="font-display text-base font-semibold text-white">Algorithm Comparison CSV</h2>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Ranked algorithm evaluation table across every identified analytical objective with suitability labels, evaluation metrics, and justifications.
            </p>
          </div>
          <button
            type="button"
            disabled={!aiResult}
            onClick={() => {
              if (!aiResult) return;
              exportAlgorithmComparisonCsv(profile, aiResult);
              setDownloadMsg('Downloaded algorithm comparison CSV.');
            }}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {aiResult ? 'Export Algorithm CSV' : 'Run AI Advisor First'}
          </button>
        </div>
      </div>

      {/* Persist Summary to Firestore */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-white">Save Summary to Cloud History</h3>
          <p className="text-xs text-slate-400 mt-1">
            Stores only the computed profiling summary, algorithm rankings, and business insights under your private Firestore account—raw dataset rows are never persisted.
          </p>
        </div>

        <button
          type="button"
          disabled={!aiResult || savingCloud || Boolean(savedId)}
          onClick={() => void onSaveToCloud()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-400 text-white text-xs font-semibold shrink-0 cursor-pointer"
        >
          {savingCloud ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : savedId ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Saved to History
            </>
          ) : (
            <>
              <CloudUpload className="w-4 h-4" />
              Save Analysis Summary
            </>
          )}
        </button>
      </div>
    </div>
  );
}
