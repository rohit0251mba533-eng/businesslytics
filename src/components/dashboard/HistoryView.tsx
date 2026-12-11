import React, { useState } from 'react';
import { Columns, FolderOpen, History, Loader2, Search, Trash2 } from 'lucide-react';
import type { SavedAnalysisDoc } from '../../types/analytics';

interface HistoryViewProps {
  analyses: SavedAnalysisDoc[];
  loading: boolean;
  onRefresh: () => void;
  onOpenAnalysis: (item: SavedAnalysisDoc) => void;
  onDeleteAnalysis: (analysisId: string) => Promise<void>;
}

export function HistoryView({
  analyses,
  loading,
  onRefresh,
  onOpenAnalysis,
  onDeleteAnalysis,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const filtered = analyses.filter(
    (a) =>
      !search.trim() ||
      a.datasetName.toLowerCase().includes(search.toLowerCase()) ||
      (a.selectedObjective ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedItems = compareIds
    .map((id) => analyses.find((a) => a.id === id))
    .filter((x): x is SavedAnalysisDoc => Boolean(x));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Analysis History</h1>
          <p className="text-xs text-slate-400 mt-1">
            Private Firestore archive of your saved dataset profiles and Gemini recommendations. Select any two to compare side-by-side.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer self-start"
        >
          {loading ? 'Refreshing...' : 'Refresh History'}
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search saved datasets or objectives..."
          className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* Side-by-Side Comparison View */}
      {comparedItems.length === 2 && (
        <div className="bg-slate-900 border border-blue-800/60 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-blue-400">
              <Columns className="w-4 h-4" />
              <h2 className="font-display text-sm font-semibold text-white">Side-by-Side Analysis Comparison</h2>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Clear Comparison
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-6 text-xs">
            {comparedItems.map((item) => (
              <div key={item.id} className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                <p className="font-display text-sm font-bold text-white">{item.datasetName}</p>
                <p className="font-mono-tabular text-slate-400">
                  {item.rowCount.toLocaleString()} rows · {item.columnCount} cols · {item.completenessPct}% complete
                </p>
                <p className="text-slate-300">
                  <span className="font-semibold text-white">Primary Objective: </span>
                  {item.selectedObjective ?? item.recommendations?.objectives?.[0]?.objectiveName ?? '—'}
                </p>
                <p className="text-slate-300">
                  <span className="font-semibold text-white">Top Algorithm: </span>
                  {item.recommendations?.objectives?.[0]?.bestAlgorithm ?? '—'}
                </p>
                <p className="text-slate-400 leading-relaxed">
                  {item.recommendations?.datasetDomainSummary}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">
          <Loader2 className="w-7 h-7 text-blue-400 animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-400">Loading saved analyses from Cloud Firestore...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
          <History className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h2 className="font-display text-base font-semibold text-white">No Saved Analyses Found</h2>
          <p className="text-xs text-slate-400 mt-1">
            After running the Gemini advisor on an uploaded dataset, click &ldquo;Save Analysis Summary&rdquo; in Reports or the header.
          </p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800">
          {filtered.map((item) => {
            const isSelected = compareIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-800/30 transition-colors"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
                    <span className="uppercase font-mono-tabular text-blue-400">{item.fileFormat}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {item.rowCount.toLocaleString()} rows × {item.columnCount} cols
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{item.completenessPct}% complete</span>
                    {item.createdAtIso && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(item.createdAtIso).toLocaleDateString()}</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">{item.datasetName}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {item.selectedObjective ?? item.recommendations?.objectives?.[0]?.objectiveName ?? 'Saved Advisory Report'}
                    {item.recommendations?.objectives?.[0]?.bestAlgorithm
                      ? ` · Best Algorithm: ${item.recommendations.objectives[0].bestAlgorithm}`
                      : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleCompare(item.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                        : 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    {isSelected ? 'Selected to Compare' : 'Compare'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenAnalysis(item)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Reopen
                  </button>

                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={async () => {
                      setDeletingId(item.id);
                      try {
                        await onDeleteAnalysis(item.id);
                      } finally {
                        setDeletingId(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-rose-950/60 border border-slate-800 hover:border-rose-800 text-slate-400 hover:text-rose-300 text-xs font-medium cursor-pointer"
                  >
                    {deletingId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
