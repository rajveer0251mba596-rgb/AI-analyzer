import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Search,
  UploadCloud,
} from 'lucide-react';
import type { ParsedDataset } from '../../types/analytics';
import { parseUploadedFile } from '../../utils/dataProfiler';

const ANALYTICAL_OBJECTIVES = [
  {
    label: 'I am not sure – Let AI decide.',
    desc: 'Gemini autonomously inspects your schema and recommends the most realistic tasks.',
  },
  {
    label: 'Predict future values.',
    desc: 'Continuous regression or time-series forecasting based on historical drivers.',
  },
  {
    label: 'Classify records into categories.',
    desc: 'Binary or multi-class supervised classification for discrete outcomes.',
  },
  {
    label: 'Discover customer segments.',
    desc: 'Unsupervised clustering or behavioral grouping without needing target labels.',
  },
  {
    label: 'Identify relationships between variables.',
    desc: 'Correlation, statistical hypothesis testing, and driver analysis.',
  },
  {
    label: 'Detect unusual patterns or anomalies.',
    desc: 'Outlier and fraud/defect detection on imbalanced or unlabeled records.',
  },
  {
    label: 'Understand business performance.',
    desc: 'Descriptive KPI variance, cohort, and executive operational diagnostics.',
  },
  {
    label: 'Discover patterns and trends.',
    desc: 'Exploratory trend decomposition, seasonality, and association mining.',
  },
];

interface NewAnalysisViewProps {
  parsedDataset: ParsedDataset | null;
  selectedObjective: string;
  businessContext: string;
  saveSampleRows: boolean;
  analyzing: boolean;
  analysisError: string | null;
  onDatasetParsed: (dataset: ParsedDataset, file: File) => void;
  onClearDataset: () => void;
  onObjectiveChange: (obj: string) => void;
  onBusinessContextChange: (ctx: string) => void;
  onSaveSampleRowsChange: (val: boolean) => void;
  onRunAiAnalysis: () => void;
  onViewProfile: () => void;
}

export function NewAnalysisView({
  parsedDataset,
  selectedObjective,
  businessContext,
  saveSampleRows,
  analyzing,
  analysisError,
  onDatasetParsed,
  onClearDataset,
  onObjectiveChange,
  onBusinessContextChange,
  onSaveSampleRowsChange,
  onRunAiAnalysis,
  onViewProfile,
}: NewAnalysisViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');

  const rowsPerPage = 20;

  const handleFile = async (file: File, sheetName?: string) => {
    setParseError(null);
    setParsing(true);
    try {
      const parsed = await parseUploadedFile(file, sheetName);
      setCurrentFile(file);
      setPage(1);
      setSearchTerm('');
      onDatasetParsed(parsed, file);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse the uploaded file.');
    } finally {
      setParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const handleSheetChange = async (sheet: string) => {
    if (!currentFile) return;
    await handleFile(currentFile, sheet);
  };

  const filteredRows = useMemo(() => {
    if (!parsedDataset) return [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return parsedDataset.rows;
    return parsedDataset.rows.filter((row) =>
      parsedDataset.headers.some((h) => String(row[h] ?? '').toLowerCase().includes(q))
    );
  }, [parsedDataset, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage;
    return filteredRows.slice(start, start + rowsPerPage);
  }, [filteredRows, safePage]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">New Dataset Analysis</h1>
        <p className="text-sm text-slate-600 mt-1">
          Upload a CSV, XLS, or XLSX file to run automated profiling and receive tailored Gemini machine learning recommendations.
        </p>
      </div>

      {/* Upload Dropzone or Loaded Summary */}
      {!parsedDataset ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors bg-white ${
            dragging ? 'border-blue-700 bg-blue-50/40' : 'border-slate-300 hover:border-slate-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xls,.xlsx"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />

          {parsing ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-9 h-9 text-blue-800 animate-spin" />
              <div className="text-sm font-semibold text-slate-900">
                Reading and profiling dataset...
              </div>
              <div className="text-xs text-slate-500">
                Inspecting column types, missingness, duplicates, outliers, and correlations
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-4">
                <UploadCloud className="w-6 h-6 text-slate-800" />
              </div>
              <h2 className="text-base font-semibold text-slate-950 mb-1">
                Drag and drop your dataset here
              </h2>
              <p className="text-xs text-slate-500 mb-5">
                Supports CSV, XLS, and XLSX workbooks up to 25 MB. All rows and columns are profiled locally in your browser.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-950 transition-colors cursor-pointer"
              >
                Browse Files
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="p-5 bg-white border border-slate-200 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-slate-950 flex flex-wrap items-center gap-2">
                <span>Upload successful: {parsedDataset.fileName}</span>
                <span className="text-xs font-normal text-slate-500 tabular-nums">
                  {parsedDataset.profile.rowCount.toLocaleString()} rows · {parsedDataset.profile.columnCount} columns · Quality {parsedDataset.profile.qualityBreakdown.overallScore}/100
                </span>
              </div>
              <div className="text-xs text-slate-600 mt-1">
                Detected {parsedDataset.profile.numericalColumns.length} numerical,{' '}
                {parsedDataset.profile.categoricalColumns.length} categorical,{' '}
                {parsedDataset.profile.dateTimeColumns.length} date/time, and{' '}
                {parsedDataset.profile.textColumns.length + parsedDataset.profile.booleanColumns.length} text/boolean columns.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {parsedDataset.availableSheets && parsedDataset.availableSheets.length > 1 && (
              <select
                aria-label="Select Excel worksheet"
                value={parsedDataset.sheetName}
                onChange={(e) => void handleSheetChange(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800"
              >
                {parsedDataset.availableSheets.map((s) => (
                  <option key={s} value={s}>
                    Sheet: {s}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={onViewProfile}
              className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Inspect Data Profile
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrentFile(null);
                onClearDataset();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Replace Dataset
            </button>
          </div>
        </div>
      )}

      {parseError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Dataset Upload Error</div>
            <div className="text-xs mt-0.5">{parseError}</div>
          </div>
        </div>
      )}

      {/* Paginated Dataset Preview (First 20 records + pagination for all remaining rows) */}
      {parsedDataset && (
        <>
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-950 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-blue-900" />
                  Dataset Explorer ({filteredRows.length.toLocaleString()} records)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Showing 20 records per page. All rows and columns are retained for profiling without silent truncation.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter rows..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-[420px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
                  <tr>
                    <th className="py-2.5 px-3 font-medium text-slate-400 tabular-nums w-12">#</th>
                    {parsedDataset.headers.map((header) => (
                      <th
                        key={header}
                        className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedRows.map((row, idx) => {
                    const rowIndex = (safePage - 1) * rowsPerPage + idx + 1;
                    return (
                      <tr key={rowIndex} className="hover:bg-slate-50/80">
                        <td className="py-2 px-3 font-mono text-slate-400 tabular-nums">{rowIndex}</td>
                        {parsedDataset.headers.map((header) => {
                          const val = row[header];
                          return (
                            <td
                              key={header}
                              className="py-2 px-3 text-slate-700 whitespace-nowrap max-w-[220px] truncate tabular-nums"
                              title={val === null ? 'Missing' : String(val)}
                            >
                              {val === null ? (
                                <span className="text-amber-700 italic">missing</span>
                              ) : (
                                String(val)
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <div className="tabular-nums">
                Page {safePage} of {totalPages} · Records {(safePage - 1) * rowsPerPage + 1}–
                {Math.min(safePage * rowsPerPage, filteredRows.length)} of {filteredRows.length.toLocaleString()}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Analytical Objective Selection & AI Trigger */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div>
              <h2 className="text-base font-semibold text-slate-950">
                What is your primary analytical objective?
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Select an optional goal or let Gemini independently evaluate all feasible analytical paths for this dataset.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {ANALYTICAL_OBJECTIVES.map((item) => {
                const active = selectedObjective === item.label;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onObjectiveChange(item.label)}
                    className={`p-4 text-left rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-900 bg-blue-50/60 text-slate-950'
                        : 'border-slate-200 bg-white hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <div className="text-xs font-semibold mb-1">{item.label}</div>
                    <div className="text-[11px] text-slate-500 leading-relaxed">{item.desc}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Business Context or Decision Goal (Optional)
                </label>
                <input
                  type="text"
                  value={businessContext}
                  onChange={(e) => onBusinessContextChange(e.target.value)}
                  maxLength={500}
                  placeholder="e.g., Reduce Q4 customer churn, forecast regional store revenue, detect fraudulent claims..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div className="flex items-end">
                <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={saveSampleRows}
                    onChange={(e) => onSaveSampleRowsChange(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-blue-900 focus:ring-blue-800"
                  />
                  <span>
                    <strong className="text-slate-800">Optional:</strong> Save a 20-row sample preview to Firestore history alongside the statistical profile and AI recommendations (off by default for data privacy).
                  </span>
                </label>
              </div>
            </div>

            {analysisError && (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">AI Analysis Failed</div>
                    <div className="mt-0.5">{analysisError}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRunAiAnalysis}
                  disabled={analyzing}
                  className="px-3 py-1.5 text-xs font-semibold text-red-900 bg-white border border-red-300 rounded-md hover:bg-red-100 shrink-0 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
              <div className="text-xs text-slate-500">
                Sends deterministic statistical profile + 12 representative sample rows to server-side Gemini API.
              </div>
              <button
                type="button"
                disabled={analyzing}
                onClick={onRunAiAnalysis}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 rounded-lg hover:opacity-95 transition-opacity disabled:opacity-60 cursor-pointer"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Running Gemini Analytical Advisor...
                  </>
                ) : (
                  <>
                    <BrainCircuit className="w-4 h-4" />
                    Generate AI Recommendations
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
