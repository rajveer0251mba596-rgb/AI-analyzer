import { ArrowRight, Database, FileSpreadsheet, Layers, PlusCircle, Table2 } from 'lucide-react';
import type { StoredAnalysisRecord } from '../../types/analytics';

interface OverviewViewProps {
  userName: string;
  history: StoredAnalysisRecord[];
  historyLoading: boolean;
  onStartNewAnalysis: () => void;
  onOpenRecord: (record: StoredAnalysisRecord) => void;
  onNavigateHistory: () => void;
}

export function OverviewView({
  userName,
  history,
  historyLoading,
  onStartNewAnalysis,
  onOpenRecord,
  onNavigateHistory,
}: OverviewViewProps) {
  const totalAnalyses = history.length;
  const latest = history[0] ?? null;
  const totalRows = history.reduce((sum, item) => sum + (item.rows || 0), 0);
  const totalCols = history.reduce((sum, item) => sum + (item.columns || 0), 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">
            Welcome back, {userName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload a dataset to run deterministic profiling, objective discovery, and Gemini ML recommendations.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartNewAnalysis}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          Quick Start Analysis
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Total Analyses Completed</span>
            <Database className="w-4 h-4 text-blue-800" />
          </div>
          <div className="text-2xl font-bold text-slate-950 tabular-nums">{totalAnalyses}</div>
          <div className="text-xs text-slate-500 mt-1">Saved in your private history</div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Latest Dataset Analyzed</span>
            <FileSpreadsheet className="w-4 h-4 text-blue-800" />
          </div>
          <div className="text-lg font-bold text-slate-950 truncate" title={latest?.fileName || 'None yet'}>
            {latest ? latest.fileName : 'No datasets yet'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {latest ? `Quality ${latest.qualityScore}/100` : 'Upload CSV, XLS, or XLSX'}
          </div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Total Rows Analyzed</span>
            <Table2 className="w-4 h-4 text-blue-800" />
          </div>
          <div className="text-2xl font-bold text-slate-950 tabular-nums">
            {totalRows.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1">Across all recorded runs</div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Total Columns Analyzed</span>
            <Layers className="w-4 h-4 text-blue-800" />
          </div>
          <div className="text-2xl font-bold text-slate-950 tabular-nums">
            {totalCols.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1">Features profiled deterministically</div>
        </div>
      </div>

      {/* Recent Analysis History */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-950">Recent Analysis History</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select any past analysis to inspect its profiling metrics, ranked algorithms, and PDF report.
            </p>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onNavigateHistory}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View All History
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {historyLoading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="p-12 text-center">
            <FileSpreadsheet className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900">No datasets analyzed yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-5">
              Upload your first CSV or Excel file to compute exact statistical profiles and generate dynamic Gemini machine learning recommendations.
            </p>
            <button
              type="button"
              onClick={onStartNewAnalysis}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-950 transition-colors cursor-pointer"
            >
              Start First Analysis
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Dataset</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Rows</th>
                  <th className="py-3 px-4 text-right">Columns</th>
                  <th className="py-3 px-4">Primary Objective</th>
                  <th className="py-3 px-4">Best Algorithm</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {history.slice(0, 6).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-5 font-medium text-slate-900 max-w-[200px] truncate">
                      {item.fileName}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(item.createdAtIso).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {item.rows.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {item.columns}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 max-w-[220px] truncate">
                      {item.primaryObjectiveDetected}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-blue-900 max-w-[180px] truncate">
                      {item.recommendedBestAlgorithm}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenRecord(item)}
                        className="text-xs font-semibold text-blue-800 hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Open Report
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
