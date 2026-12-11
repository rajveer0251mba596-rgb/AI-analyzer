import { useMemo, useState } from 'react';
import { Award, GitCompare } from 'lucide-react';
import type { DatasetProfile, GeminiAnalysisReport } from '../../types/analytics';

interface AlgorithmComparisonViewProps {
  profile: DatasetProfile | null;
  report: GeminiAnalysisReport | null;
  onGoToUpload: () => void;
}

export function AlgorithmComparisonView({
  profile,
  report,
  onGoToUpload,
}: AlgorithmComparisonViewProps) {
  const [selectedObjIndex, setSelectedObjIndex] = useState<number | 'all'>('all');

  const flattened = useMemo(() => {
    if (!report) return [];
    const list: {
      objectiveName: string;
      taskCategory: string;
      bestAlgorithm: string;
      algorithm: GeminiAnalysisReport['analytical_objectives'][0]['ranked_algorithms'][0];
    }[] = [];

    report.analytical_objectives.forEach((obj, idx) => {
      if (selectedObjIndex !== 'all' && selectedObjIndex !== idx) return;
      for (const alg of obj.ranked_algorithms) {
        list.push({
          objectiveName: obj.objective,
          taskCategory: obj.task_category,
          bestAlgorithm: obj.best_algorithm,
          algorithm: alg,
        });
      }
    });
    return list;
  }, [report, selectedObjIndex]);

  if (!profile || !report) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <GitCompare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <h2 className="text-base font-semibold text-slate-950">No algorithms to compare yet</h2>
        <p className="text-xs text-slate-500 mt-1 mb-5">
          Run an AI analysis first to compare recommended machine learning algorithms side by side.
        </p>
        <button
          type="button"
          onClick={onGoToUpload}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-950 cursor-pointer"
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">
            Algorithm Comparison Matrix
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Qualitative and structural trade-off matrix for <strong>{profile.fileName}</strong> (no fabricated benchmark scores)
          </p>
        </div>
      </div>

      {/* Best Algorithm Summary Strip per Objective */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {report.analytical_objectives.map((obj, idx) => (
          <div key={idx} className="p-5 bg-white border border-slate-200 rounded-xl">
            <div className="text-xs text-slate-500 mb-1">{obj.task_category}</div>
            <div className="text-sm font-semibold text-slate-900 mb-2">{obj.objective}</div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900">
              <Award className="w-4 h-4 text-blue-800 shrink-0" />
              Best Choice: {obj.best_algorithm}
            </div>
          </div>
        ))}
      </div>

      {/* Objective Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSelectedObjIndex('all')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            selectedObjIndex === 'all' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All Objectives
        </button>
        {report.analytical_objectives.map((obj, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setSelectedObjIndex(idx)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer max-w-[220px] truncate ${
              selectedObjIndex === idx ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
            title={obj.objective}
          >
            {obj.objective}
          </button>
        ))}
      </div>

      {/* Comparison Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3.5 px-4">Algorithm &amp; Rank</th>
                <th className="py-3.5 px-3">Analytical Objective</th>
                <th className="py-3.5 px-3">Suitability</th>
                <th className="py-3.5 px-3">Interpretability</th>
                <th className="py-3.5 px-3">Complexity</th>
                <th className="py-3.5 px-3">Scalability</th>
                <th className="py-3.5 px-4">Data &amp; Preprocessing</th>
                <th className="py-3.5 px-4">Evaluation Metrics</th>
                <th className="py-3.5 px-4">Key Advantages</th>
                <th className="py-3.5 px-4">Key Limitations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {flattened.map(({ objectiveName, bestAlgorithm, algorithm }, idx) => {
                const isBest = algorithm.rank === 1 || algorithm.name === bestAlgorithm;
                return (
                  <tr
                    key={`${objectiveName}-${algorithm.name}-${idx}`}
                    className={isBest ? 'bg-blue-50/35' : 'hover:bg-slate-50/60'}
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-950">{algorithm.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        Rank #{algorithm.rank}
                        {isBest && <span className="text-blue-800 font-semibold"> · Top Pick</span>}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 min-w-[160px]">{objectiveName}</td>
                    <td className="py-3.5 px-3 whitespace-nowrap font-semibold text-slate-900">
                      {algorithm.suitability_level}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-slate-700">
                      {algorithm.interpretability}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-slate-700">
                      {algorithm.computational_complexity}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-slate-700">
                      {algorithm.scalability}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 min-w-[190px]">
                      {algorithm.preprocessing.join('; ')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium min-w-[150px]">
                      {algorithm.evaluation_metrics.join(', ')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 min-w-[200px]">
                      {algorithm.advantages.join('; ')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 min-w-[200px]">
                      {algorithm.limitations.join('; ')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
