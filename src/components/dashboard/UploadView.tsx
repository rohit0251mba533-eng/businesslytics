import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import {
  parseDatasetFile,
  reparseExcelSheet,
  SAMPLE_REAL_ESTATE_CSV,
} from '../../utils/datasetParser';
import type { ParsedDataset } from '../../types/analytics';

interface UploadViewProps {
  dataset: ParsedDataset | null;
  rawFile: File | null;
  maxFileSizeMb: number;
  maxRowsToProcess: number;
  aiSampleRows: number;
  consentGiven: boolean;
  onConsentChange: (consent: boolean) => void;
  onDatasetLoaded: (dataset: ParsedDataset, file: File | null) => void;
  onRunAiAnalysis: () => void;
  aiLoading: boolean;
  onGoToProfiling: () => void;
}

export function UploadView({
  dataset,
  rawFile,
  maxFileSizeMb,
  maxRowsToProcess,
  aiSampleRows,
  consentGiven,
  onConsentChange,
  onDatasetLoaded,
  onRunAiAnalysis,
  aiLoading,
  onGoToProfiling,
}: UploadViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressStage, setProgressStage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setParsing(true);
    setProgressPct(5);
    setProgressStage('Validating file');
    try {
      const parsed = await parseDatasetFile(file, {
        maxFileSizeMb,
        maxRowsToProcess,
        onProgress: (pct, stage) => {
          setProgressPct(pct);
          setProgressStage(stage);
        },
      });
      onDatasetLoaded(parsed, file);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process the uploaded file.');
    } finally {
      setParsing(false);
    }
  };

  const handleSheetChange = async (sheetName: string) => {
    if (!rawFile) return;
    setErrorMsg(null);
    setParsing(true);
    setProgressPct(25);
    setProgressStage(`Switching to worksheet "${sheetName}"`);
    try {
      const parsed = await reparseExcelSheet(rawFile, sheetName, {
        maxFileSizeMb,
        maxRowsToProcess,
        onProgress: (pct, stage) => {
          setProgressPct(pct);
          setProgressStage(stage);
        },
      });
      onDatasetLoaded(parsed, rawFile);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load worksheet.');
    } finally {
      setParsing(false);
    }
  };

  const handleLoadSampleRealEstate = async () => {
    setErrorMsg(null);
    const sampleFile = new File([SAMPLE_REAL_ESTATE_CSV], 'sample_real_estate_listings.csv', {
      type: 'text/csv',
    });
    setParsing(true);
    setProgressPct(20);
    setProgressStage('Parsing sample real estate dataset');
    try {
      const parsed = await parseDatasetFile(sampleFile, {
        maxFileSizeMb,
        maxRowsToProcess,
        onProgress: (pct, stage) => {
          setProgressPct(pct);
          setProgressStage(stage);
        },
      });
      onDatasetLoaded({ ...parsed, isSampleDataset: true }, sampleFile);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to parse sample dataset.');
    } finally {
      setParsing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Upload Dataset</h1>
          <p className="text-sm text-slate-400 mt-1">
            Ingest CSV, XLSX, or XLS files. All rows and columns (up to {maxRowsToProcess.toLocaleString()} rows, {maxFileSizeMb} MB) are profiled locally in your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadSampleRealEstate}
          disabled={parsing}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors self-start cursor-pointer whitespace-nowrap shrink-0"
        >
          <FileSpreadsheet className="w-4 h-4 text-blue-400" />
          Load Sample Real Estate CSV
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-800/80 flex items-start gap-3 text-sm text-rose-200">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-100">Dataset Ingestion Error</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) void handleFile(dropped);
        }}
        className={`rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          dragActive
            ? 'border-blue-500 bg-blue-950/25'
            : 'border-slate-700 bg-slate-900/50 hover:border-slate-600'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            if (chosen) void handleFile(chosen);
            e.target.value = '';
          }}
        />

        <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto mb-4 text-blue-400">
          {parsing ? <Loader2 className="w-6 h-6 animate-spin" /> : <UploadCloud className="w-6 h-6" />}
        </div>

        <h2 className="font-display text-base font-semibold text-white">
          {dataset ? 'Replace current dataset or drop a new file' : 'Drag and drop your CSV or Excel file here'}
        </h2>
        <p className="text-xs text-slate-400 mt-1.5 mb-5">
          Supported formats: .csv, .xlsx, .xls · Max size: {maxFileSizeMb} MB · Configurable in Settings
        </p>

        <button
          type="button"
          disabled={parsing}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
        >
          {dataset ? (
            <>
              <RefreshCw className="w-4 h-4" />
              Replace File
            </>
          ) : (
            'Browse Local Files'
          )}
        </button>

        {parsing && (
          <div className="max-w-md mx-auto mt-6">
            <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
              <span>{progressStage}</span>
              <span className="font-mono-tabular">{progressPct}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Active Dataset Summary + Consent + Preview */}
      {dataset && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium mb-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {dataset.isSampleDataset ? 'Sample Dataset Loaded' : 'Uploaded Dataset Profiled'}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-white">{dataset.fileName}</h3>
                <p className="text-xs text-slate-400 mt-1 font-mono-tabular">
                  {dataset.rows.length.toLocaleString()} rows · {dataset.headers.length} columns ·{' '}
                  {(dataset.fileSizeBytes / 1024).toFixed(1)} KB
                  {dataset.emptyRowsRemoved > 0 && ` · ${dataset.emptyRowsRemoved} blank rows skipped`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {dataset.sheetNames.length > 1 && (
                  <div className="flex items-center gap-2">
                    <label htmlFor="sheet-select" className="text-xs text-slate-400">
                      Worksheet:
                    </label>
                    <select
                      id="sheet-select"
                      value={dataset.selectedSheet}
                      onChange={(e) => void handleSheetChange(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-blue-500 focus:outline-none"
                    >
                      {dataset.sheetNames.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onGoToProfiling}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Inspect Full Profile
                </button>
              </div>
            </div>

            {/* Warnings if row limit or duplicate headers occurred */}
            {(dataset.rowLimitReached || dataset.duplicateHeaders.length > 0) && (
              <div className="mt-4 space-y-2">
                {dataset.rowLimitReached && (
                  <p className="text-xs text-amber-300">
                    Row processing cap reached: profiled first {dataset.rowLimitApplied.toLocaleString()} of{' '}
                    {dataset.totalRowsInFile.toLocaleString()} rows in file. Increase the limit in Settings to process more rows.
                  </p>
                )}
                {dataset.duplicateHeaders.length > 0 && (
                  <p className="text-xs text-amber-300">
                    Duplicate headers detected ({dataset.duplicateHeaders.join(', ')}) and disambiguated with numeric suffixes.
                  </p>
                )}
              </div>
            )}

            {/* Gemini Privacy & Sampling Consent */}
            <div className="mt-5 p-4 rounded-lg bg-slate-950 border border-slate-800">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">Gemini AI Metadata &amp; Privacy Disclosure</p>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Businesslytics sends computed column profiles, statistical distributions, quality findings, and up to{' '}
                    <span className="font-mono-tabular text-slate-200">{aiSampleRows}</span> representative sample rows through a secure server-side endpoint to Google Gemini. Complete raw datasets are not stored permanently in Firestore by default.
                  </p>

                  <label className="mt-3 flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={consentGiven}
                      onChange={(e) => onConsentChange(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-600 bg-slate-900 text-blue-600 focus:ring-blue-500"
                    />
                    <span>I consent to sending computed profiling metadata and {aiSampleRows} sample rows to Gemini for analysis.</span>
                  </label>

                  <div className="mt-4">
                    <button
                      type="button"
                      disabled={!consentGiven || aiLoading}
                      onClick={onRunAiAnalysis}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      {aiLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Running Gemini Analytics Advisor...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Generate AI Recommendations &amp; Insights
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Dataset Preview Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">
                Dataset Preview (First {Math.min(25, dataset.rows.length)} of {dataset.rows.length.toLocaleString()} Rows)
              </h3>
              <span className="text-xs text-slate-400 font-mono-tabular">{dataset.headers.length} Columns</span>
            </div>
            <div className="overflow-x-auto max-h-[380px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-950 border-b border-slate-800 text-slate-300">
                  <tr>
                    <th className="py-2.5 px-3 font-mono-tabular text-slate-500 w-10">#</th>
                    {dataset.headers.map((h) => (
                      <th key={h} className="py-2.5 px-3 font-semibold whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {dataset.rows.slice(0, 25).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/40">
                      <td className="py-2 px-3 font-mono-tabular text-slate-500">{idx + 1}</td>
                      {dataset.headers.map((h) => {
                        const rawVal = row[h];
                        const display =
                          rawVal === null || rawVal === undefined || String(rawVal).trim() === ''
                            ? '—'
                            : String(rawVal);
                        return (
                          <td
                            key={h}
                            className={`py-2 px-3 whitespace-nowrap max-w-[220px] truncate ${
                              display === '—' ? 'text-slate-600' : 'text-slate-200 font-mono-tabular'
                            }`}
                            title={display}
                          >
                            {display}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
