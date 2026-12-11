import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  Search,
  ShieldAlert,
  Wrench,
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
import type { ColumnProfile, DatasetProfile } from '../../types/analytics';

interface ProfilingViewProps {
  profile: DatasetProfile | null;
  onGoToUpload: () => void;
}

export function ProfilingView({ profile, onGoToUpload }: ProfilingViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [selectedColName, setSelectedColName] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'columns' | 'visuals' | 'quality' | 'preprocessing'>('columns');

  const activeCol: ColumnProfile | undefined = useMemo(() => {
    if (!profile || profile.columns.length === 0) return undefined;
    return profile.columns.find((c) => c.name === selectedColName) ?? profile.columns[0];
  }, [profile, selectedColName]);

  const filteredColumns = useMemo(() => {
    if (!profile) return [];
    return profile.columns.filter((c) => {
      const matchesSearch =
        !searchTerm.trim() ||
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.semanticType.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType =
        typeFilter === 'all' ||
        (typeFilter === 'numerical' && (c.inferredType === 'integer' || c.inferredType === 'float')) ||
        (typeFilter === 'categorical' && (c.inferredType === 'categorical' || c.inferredType === 'boolean')) ||
        (typeFilter === 'temporal' && (c.inferredType === 'date' || c.inferredType === 'datetime')) ||
        (typeFilter === 'issues' && (c.missingCount > 0 || c.leakageRisk !== 'none' || c.inferredType === 'mixed' || c.inferredType === 'constant'));
      return matchesSearch && matchesType;
    });
  }, [profile, searchTerm, typeFilter]);

  if (!profile) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
        <Database className="w-10 h-10 text-blue-400 mx-auto mb-3" />
        <h2 className="font-display text-lg font-semibold text-white">No Dataset Profiled Yet</h2>
        <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
          Upload a CSV or Excel dataset first to compute column statistics, completeness metrics, quality diagnostics, and correlations.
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

  const { overview } = profile;

  const typeDistributionData = [
    { name: 'Numerical', count: overview.numericalColumns, fill: '#3B82F6' },
    { name: 'Categorical', count: overview.categoricalColumns, fill: '#6366F1' },
    { name: 'Date/Time', count: overview.dateColumns, fill: '#0EA5E9' },
    { name: 'Boolean', count: overview.booleanColumns, fill: '#10B981' },
    { name: 'Text', count: overview.textColumns, fill: '#F59E0B' },
    { name: 'Identifier', count: overview.identifierColumns, fill: '#64748B' },
    { name: 'Constant/Mixed', count: overview.constantColumns + overview.mixedColumns, fill: '#EF4444' },
  ].filter((d) => d.count > 0);

  const missingChartData = profile.columns
    .map((c) => ({ name: c.name, missingPct: c.missingPct, missingCount: c.missingCount }))
    .sort((a, b) => b.missingPct - a.missingPct)
    .slice(0, 14);

  const outlierChartData = profile.columns
    .filter((c) => (c.outlierCount ?? 0) > 0)
    .map((c) => ({ name: c.name, outliers: c.outlierCount ?? 0, pct: c.outlierPct ?? 0 }))
    .slice(0, 12);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Automatic Data Profiling</h1>
          <p className="text-xs text-slate-400 mt-1 font-mono-tabular">
            {overview.fileName} · {overview.rowCount.toLocaleString()} rows · {overview.columnCount} columns · Est.{' '}
            {(overview.estimatedMemoryBytes / 1024).toFixed(1)} KB in memory
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 overflow-x-auto">
          {(
            [
              { id: 'columns', label: 'Column Matrix' },
              { id: 'visuals', label: 'Charts & Heatmap' },
              { id: 'quality', label: `Quality (${profile.qualityIssues.length})` },
              { id: 'preprocessing', label: `Preprocessing (${profile.preprocessing.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === tab.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* General Overview KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <p className="text-xs text-slate-400">Completeness</p>
          <p className="font-mono-tabular text-xl font-bold text-white mt-1">{overview.completenessPct}%</p>
          <p className="text-[11px] text-slate-500 mt-0.5 font-mono-tabular">
            {overview.missingCells.toLocaleString()} / {overview.totalCells.toLocaleString()} missing
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <p className="text-xs text-slate-400">Duplicate Rows</p>
          <p className="font-mono-tabular text-xl font-bold text-white mt-1">{overview.duplicateRows.toLocaleString()}</p>
          <p className="text-[11px] text-slate-500 mt-0.5 font-mono-tabular">
            {overview.emptyRowsRemoved} blank skipped
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <p className="text-xs text-slate-400">Numerical Cols</p>
          <p className="font-mono-tabular text-xl font-bold text-blue-400 mt-1">{overview.numericalColumns}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Integer &amp; Float</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <p className="text-xs text-slate-400">Categorical / Bool</p>
          <p className="font-mono-tabular text-xl font-bold text-indigo-400 mt-1">
            {overview.categoricalColumns + overview.booleanColumns}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {overview.categoricalColumns} cat · {overview.booleanColumns} bool
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <p className="text-xs text-slate-400">Date &amp; Text Cols</p>
          <p className="font-mono-tabular text-xl font-bold text-white mt-1">
            {overview.dateColumns + overview.textColumns}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {overview.dateColumns} date · {overview.textColumns} text
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <p className="text-xs text-slate-400">IDs &amp; Constants</p>
          <p className="font-mono-tabular text-xl font-bold text-amber-400 mt-1">
            {overview.identifierColumns + overview.constantColumns}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {overview.identifierColumns} ID · {overview.constantColumns} const
          </p>
        </div>
      </div>

      {/* TAB 1: Column-by-Column Table */}
      {activeTab === 'columns' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter columns by name or semantic type..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800 overflow-x-auto">
              {[
                { id: 'all', label: 'All' },
                { id: 'numerical', label: 'Numerical' },
                { id: 'categorical', label: 'Categorical' },
                { id: 'temporal', label: 'Dates' },
                { id: 'issues', label: 'Has Alerts' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTypeFilter(f.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap cursor-pointer ${
                    typeFilter === f.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">Column</th>
                  <th className="py-3 px-3 font-semibold">Inferred / Semantic Type</th>
                  <th className="py-3 px-3 font-semibold text-right">Missing</th>
                  <th className="py-3 px-3 font-semibold text-right">Unique</th>
                  <th className="py-3 px-3 font-semibold text-right">Mean / Mode</th>
                  <th className="py-3 px-3 font-semibold text-right">Median / Std</th>
                  <th className="py-3 px-3 font-semibold text-right">Min / Q1–Q3 / Max</th>
                  <th className="py-3 px-3 font-semibold">Modeling Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredColumns.map((col) => {
                  const isNumeric = col.inferredType === 'integer' || col.inferredType === 'float';
                  return (
                    <tr
                      key={col.name}
                      onClick={() => {
                        setSelectedColName(col.name);
                        setActiveTab('visuals');
                      }}
                      className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold text-white whitespace-nowrap">{col.name}</td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="text-slate-200 capitalize">{col.inferredType}</span>
                        <span className="text-slate-600 mx-1.5">·</span>
                        <span className="text-slate-400">{col.semanticType.replace(/_/g, ' ')}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap">
                        <span className={col.missingPct > 20 ? 'text-rose-400' : col.missingCount > 0 ? 'text-amber-300' : 'text-slate-300'}>
                          {col.missingCount} ({col.missingPct}%)
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap text-slate-200">
                        {col.uniqueCount.toLocaleString()} ({col.cardinalityLevel})
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap text-slate-200">
                        {isNumeric ? col.mean?.toLocaleString() : col.mode ? `"${col.mode.slice(0, 18)}"` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap text-slate-300">
                        {isNumeric ? `${col.median?.toLocaleString()} / σ ${col.stdDev?.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap text-slate-300">
                        {isNumeric
                          ? `${col.min} · [${col.q1}–${col.q3}] · ${col.max}`
                          : col.minDate
                            ? `${col.minDate} to ${col.maxDate}`
                            : '—'}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {col.isPotentialIdentifier ? (
                          <span className="text-amber-300 font-medium">Identifier (Exclude)</span>
                        ) : col.leakageRisk !== 'none' ? (
                          <span className="text-rose-400 font-medium">Leakage Risk ({col.leakageRisk})</span>
                        ) : (
                          <span className="text-slate-300 capitalize">Target fit: {col.targetSuitability}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Visualizations & Correlation Heatmap */}
      {activeTab === 'visuals' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Data Type Distribution */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-sm font-semibold text-white">Column Type Distribution</h3>
                <span className="text-xs text-slate-400 font-mono-tabular">{overview.columnCount} columns</span>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={typeDistributionData} layout="vertical" margin={{ left: 16, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis type="number" stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                    <YAxis dataKey="name" type="category" stroke="#CBD5E1" fontSize={11} width={100} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0F172A', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                    />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                      {typeDistributionData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Missing Value Chart */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-sm font-semibold text-white">Missing Value Percentage by Column</h3>
                <span className="text-xs text-slate-400 font-mono-tabular">Overall {overview.completenessPct}% complete</span>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={missingChartData} margin={{ bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} angle={-25} textAnchor="end" interval={0} height={54} />
                    <YAxis stroke="#94A3B8" fontSize={11} unit="%" domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0F172A', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                    />
                    <Bar dataKey="missingPct" name="Missing %" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Interactive Column Distribution Inspector + Outliers */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">
                    Column Distribution Inspector
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {activeCol?.histogram
                      ? 'Histogram bins computed across all non-null observations'
                      : activeCol?.topCategories
                        ? 'Top categorical value frequencies'
                        : 'Summary profile'}
                  </p>
                </div>
                <select
                  value={activeCol?.name ?? ''}
                  onChange={(e) => setSelectedColName(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-blue-500 focus:outline-none"
                >
                  {profile.columns.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.inferredType})
                    </option>
                  ))}
                </select>
              </div>

              <div className="h-64">
                {activeCol?.histogram && activeCol.histogram.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activeCol.histogram} margin={{ bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="bin" stroke="#94A3B8" fontSize={10} angle={-20} textAnchor="end" height={48} />
                      <YAxis stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0F172A', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                      />
                      <Bar dataKey="count" name="Rows" fill="#2563EB" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : activeCol?.topCategories && activeCol.topCategories.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activeCol.topCategories} layout="vertical" margin={{ left: 20, right: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis type="number" stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                      <YAxis dataKey="value" type="category" stroke="#CBD5E1" fontSize={11} width={110} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0F172A', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                      />
                      <Bar dataKey="count" name="Frequency" fill="#6366F1" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    <div className="text-center">
                      <BarChart3 className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                      <p>
                        {activeCol?.minDate
                          ? `Temporal span: ${activeCol.minDate} to ${activeCol.maxDate} (${activeCol.temporalSpanDays} days)`
                          : `Unique values: ${activeCol?.uniqueCount ?? 0} (${activeCol?.inferredType})`}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Outlier Counts Chart */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-sm font-semibold text-white">Outliers Detected per Numerical Feature (1.5×IQR)</h3>
                <span className="text-xs text-slate-400 font-mono-tabular">{outlierChartData.length} features</span>
              </div>
              <div className="h-64">
                {outlierChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={outlierChartData} margin={{ bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} angle={-20} textAnchor="end" height={48} />
                      <YAxis stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0F172A', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                      />
                      <Bar dataKey="outliers" name="Outlier Count" fill="#EC4899" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No 1.5×IQR statistical outliers detected across numerical columns.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Correlation Heatmap Matrix */}
          {profile.correlationMatrix.columns.length >= 2 && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <div className="mb-4">
                <h3 className="font-display text-sm font-semibold text-white">
                  Numerical Correlation Heatmap (Pearson r)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Computed across all paired non-null numerical observations. Values near +1.0 (blue) or -1.0 (rose) indicate strong linear co-movement.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="border-collapse text-[11px] font-mono-tabular">
                  <thead>
                    <tr>
                      <th className="p-2 text-left text-slate-400">Feature</th>
                      {profile.correlationMatrix.columns.map((col) => (
                        <th key={col} className="p-2 text-center text-slate-300 max-w-[90px] truncate" title={col}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {profile.correlationMatrix.columns.map((rowCol, rIdx) => (
                      <tr key={rowCol}>
                        <td className="p-2 font-semibold text-slate-200 whitespace-nowrap max-w-[140px] truncate" title={rowCol}>
                          {rowCol}
                        </td>
                        {profile.correlationMatrix.matrix[rIdx].map((val, cIdx) => {
                          const abs = Math.abs(val);
                          const bg =
                            rIdx === cIdx
                              ? 'rgba(59, 130, 246, 0.35)'
                              : val >= 0
                                ? `rgba(37, 99, 235, ${Math.min(0.85, abs * 0.85)})`
                                : `rgba(225, 29, 72, ${Math.min(0.85, abs * 0.85)})`;
                          return (
                            <td
                              key={cIdx}
                              className="p-2 text-center border border-slate-950 text-white min-w-[62px]"
                              style={{ backgroundColor: bg }}
                            >
                              {val.toFixed(2)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Data Quality Issues */}
      {activeTab === 'quality' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center gap-2.5 mb-5">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <h3 className="font-display text-base font-semibold text-white">
              Automated Data Quality Diagnostics
            </h3>
          </div>

          {profile.qualityIssues.length === 0 ? (
            <div className="p-6 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-3 text-sm text-emerald-300">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>Zero critical data quality defects detected in the uploaded dataset.</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {profile.qualityIssues.map((issue) => (
                <div key={issue.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs mb-1">
                      <span
                        className={`font-semibold uppercase tracking-wide ${
                          issue.severity === 'high'
                            ? 'text-rose-400'
                            : issue.severity === 'medium'
                              ? 'text-amber-300'
                              : 'text-blue-400'
                        }`}
                      >
                        {issue.severity} severity
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400">{issue.category}</span>
                      {issue.column && (
                        <>
                          <span className="text-slate-600">·</span>
                          <span className="font-mono-tabular text-slate-200">{issue.column}</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-white">{issue.title}</p>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{issue.description}</p>
                  </div>
                  {issue.metricValue && (
                    <span className="font-mono-tabular text-xs text-slate-300 shrink-0">{issue.metricValue}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Preprocessing Recommendations */}
      {activeTab === 'preprocessing' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-2.5">
              <Wrench className="w-5 h-5 text-blue-400" />
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Non-Destructive Preprocessing Blueprint
                </h3>
                <p className="text-xs text-slate-400">
                  Original uploaded values are never modified silently. Apply these steps in your modeling pipeline.
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 text-slate-300">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Priority</th>
                  <th className="py-2.5 px-3 font-semibold">Column</th>
                  <th className="py-2.5 px-3 font-semibold">Recommended Technique</th>
                  <th className="py-2.5 px-3 font-semibold">Justification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {profile.preprocessing.map((step) => (
                  <tr key={step.id} className="hover:bg-slate-800/30">
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`font-semibold uppercase ${
                          step.priority === 'required'
                            ? 'text-rose-400'
                            : step.priority === 'recommended'
                              ? 'text-blue-400'
                              : 'text-slate-400'
                        }`}
                      >
                        {step.priority}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-white whitespace-nowrap">{step.column}</td>
                    <td className="py-3 px-3 font-medium text-indigo-300 whitespace-nowrap">{step.technique}</td>
                    <td className="py-3 px-3 text-slate-300 leading-relaxed">{step.rationale}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 p-3.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-2.5 text-xs text-slate-400">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Fit all scalers, imputers, and encoders strictly on training folds to prevent data leakage into validation splits.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
