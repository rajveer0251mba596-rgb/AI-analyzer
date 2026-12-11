import { useMemo, useState } from 'react';
import { History, Search, Trash2 } from 'lucide-react';
import type { StoredAnalysisRecord } from '../../types/analytics';

interface AnalysisHistoryViewProps {
  history: StoredAnalysisRecord[];
  loading: boolean;
  onOpenRecord: (record: StoredAnalysisRecord) => void;
  onDeleteRecord: (id: string) => Promise<void>;
  onStartNewAnalysis: () => void;
}

export function AnalysisHistoryView({
  history,
  loading,
  onOpenRecord,
  onDeleteRecord,
  onStartNewAnalysis,
}: AnalysisHistoryViewProps) {
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (r) =>
        r.fileName.toLowerCase().includes(q) ||
        r.primaryObjectiveDetected.toLowerCase().includes(q) ||
        r.recommendedBestAlgorithm.toLowerCase().includes(q)
    );
  }, [history, search]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteRecord(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">Analysis History</h1>
          <p className="text-sm text-slate-600 mt-1">
            Private Cloud Firestore archive of your dataset profiles and Gemini recommendations
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filename, objective, or model..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-slate-900">
              {history.length === 0 ? 'No saved analyses yet' : 'No matching records'}
            </h2>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              {history.length === 0
                ? 'Run your first dataset analysis to store its profiling summary and AI recommendations here.'
                : 'Try adjusting your search query.'}
            </p>
            {history.length === 0 && (
              <button
                type="button"
                onClick={onStartNewAnalysis}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-950 cursor-pointer"
              >
                Start New Analysis
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3.5 px-5">Dataset Filename</th>
                  <th className="py-3.5 px-4">Analysis Date</th>
                  <th className="py-3.5 px-4 text-right">Rows</th>
                  <th className="py-3.5 px-4 text-right">Columns</th>
                  <th className="py-3.5 px-4">Main Analytical Objective</th>
                  <th className="py-3.5 px-4">Recommended Best Algorithm</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-5 font-semibold text-slate-900 max-w-[200px] truncate">
                      {item.fileName}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(item.createdAtIso).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                      {item.rows.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                      {item.columns}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 max-w-[240px] truncate">
                      {item.primaryObjectiveDetected}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-blue-900 max-w-[180px] truncate">
                      {item.recommendedBestAlgorithm}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => onOpenRecord(item)}
                        className="text-xs font-semibold text-blue-800 hover:underline cursor-pointer"
                      >
                        Open Report
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => void handleDelete(item.id)}
                        className="inline-flex items-center text-xs text-slate-400 hover:text-red-700 disabled:opacity-40 cursor-pointer"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
