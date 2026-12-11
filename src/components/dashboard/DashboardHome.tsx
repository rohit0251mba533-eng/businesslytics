import React from 'react';
import {
  ArrowRight,
  Cpu,
  Database,
  FileText,
  History,
  UploadCloud,
} from 'lucide-react';
import type {
  DashboardSection,
  DatasetProfile,
  GeminiAnalysisResult,
  SavedAnalysisDoc,
} from '../../types/analytics';

interface DashboardHomeProps {
  userName: string;
  profile: DatasetProfile | null;
  aiResult: GeminiAnalysisResult | null;
  historyCount: number;
  recentAnalyses: SavedAnalysisDoc[];
  onNavigate: (section: DashboardSection) => void;
  onOpenSaved: (item: SavedAnalysisDoc) => void;
}

export function DashboardHome({
  userName,
  profile,
  aiResult,
  historyCount,
  recentAnalyses,
  onNavigate,
  onOpenSaved,
}: DashboardHomeProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-400">Executive Workspace</p>
          <h1 className="font-display text-2xl font-bold text-white mt-0.5">
            Welcome back, {userName}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer self-start"
        >
          <UploadCloud className="w-4 h-4" />
          Upload New Dataset
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <p className="text-xs text-slate-400">Active Dataset</p>
          <p className="font-display text-base font-bold text-white mt-1 truncate">
            {profile ? profile.overview.fileName : 'None Loaded'}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono-tabular">
            {profile
              ? `${profile.overview.rowCount.toLocaleString()} rows · ${profile.overview.columnCount} cols`
              : 'Upload CSV or Excel'}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <p className="text-xs text-slate-400">Completeness Score</p>
          <p className="font-mono-tabular text-2xl font-bold text-white mt-1">
            {profile ? `${profile.overview.completenessPct}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {profile ? `${profile.qualityIssues.length} quality findings` : 'Pending upload'}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <p className="text-xs text-slate-400">AI Objectives</p>
          <p className="font-mono-tabular text-2xl font-bold text-blue-400 mt-1">
            {aiResult ? aiResult.objectives.length : '0'}
          </p>
          <p className="text-xs text-slate-500 mt-1 truncate">
            {aiResult?.objectives[0]?.bestAlgorithm
              ? `Top: ${aiResult.objectives[0].bestAlgorithm}`
              : 'Run Gemini Advisor'}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <p className="text-xs text-slate-400">Saved Cloud Reports</p>
          <p className="font-mono-tabular text-2xl font-bold text-white mt-1">{historyCount}</p>
          <p className="text-xs text-slate-500 mt-1">Stored privately in Firestore</p>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid md:grid-cols-3 gap-5">
        <button
          type="button"
          onClick={() => onNavigate('profiling')}
          className="text-left p-6 rounded-xl bg-slate-900 hover:bg-slate-800/70 border border-slate-800 transition-colors cursor-pointer group"
        >
          <Database className="w-5 h-5 text-blue-400 mb-3" />
          <h2 className="font-display text-base font-semibold text-white flex items-center justify-between">
            Automatic Data Profiling
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
          </h2>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            Inspect full column statistics, missing-value charts, IQR outlier counts, Pearson correlations, and preprocessing advice.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('recommendations')}
          className="text-left p-6 rounded-xl bg-slate-900 hover:bg-slate-800/70 border border-slate-800 transition-colors cursor-pointer group"
        >
          <Cpu className="w-5 h-5 text-indigo-400 mb-3" />
          <h2 className="font-display text-base font-semibold text-white flex items-center justify-between">
            AI Recommendations
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
          </h2>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            Review ranked machine learning and statistical models dynamically evaluated by Gemini for your dataset.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="text-left p-6 rounded-xl bg-slate-900 hover:bg-slate-800/70 border border-slate-800 transition-colors cursor-pointer group"
        >
          <FileText className="w-5 h-5 text-emerald-400 mb-3" />
          <h2 className="font-display text-base font-semibold text-white flex items-center justify-between">
            PDF &amp; CSV Reports
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
          </h2>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            Export complete executive PDF advisory deliverables, column profiling sheets, and algorithm matrices.
          </p>
        </button>
      </div>

      {/* Recent Saved History */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-blue-400" />
            <h2 className="font-display text-sm font-semibold text-white">Recent Saved Analyses</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
          >
            View All
          </button>
        </div>

        {recentAnalyses.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">
            No saved reports yet. Upload a dataset, run the Gemini Advisor, and save your report to Firestore history.
          </p>
        ) : (
          <div className="divide-y divide-slate-800">
            {recentAnalyses.slice(0, 4).map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-white">{item.datasetName}</p>
                  <p className="text-xs text-slate-400 font-mono-tabular">
                    {item.rowCount.toLocaleString()} rows · {item.columnCount} cols ·{' '}
                    {item.recommendations?.objectives?.[0]?.bestAlgorithm ?? 'Saved profile'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSaved(item)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white cursor-pointer shrink-0"
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
