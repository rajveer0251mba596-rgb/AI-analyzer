import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Info,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DatasetProfile } from '../../types/analytics';

interface DatasetProfileViewProps {
  profile: DatasetProfile | null;
  onGoToUpload: () => void;
}

const CHART_COLORS = ['#0F172A', '#1E3A8A', '#2563EB', '#4F46E5', '#64748B'];

function getCorrelationCellColor(r: number): { bg: string; text: string } {
  const abs = Math.abs(r);
  if (r >= 0) {
    if (abs >= 0.75) return { bg: 'bg-blue-900', text: 'text-white' };
    if (abs >= 0.45) return { bg: 'bg-blue-600', text: 'text-white' };
    if (abs >= 0.2) return { bg: 'bg-blue-100', text: 'text-blue-950' };
    return { bg: 'bg-slate-50', text: 'text-slate-600' };
  }
  if (abs >= 0.75) return { bg: 'bg-rose-800', text: 'text-white' };
  if (abs >= 0.45) return { bg: 'bg-rose-500', text: 'text-white' };
  if (abs >= 0.2) return { bg: 'bg-rose-100', text: 'text-rose-950' };
  return { bg: 'bg-slate-50', text: 'text-slate-600' };
}

export function DatasetProfileView({ profile, onGoToUpload }: DatasetProfileViewProps) {
  const [selectedNumCol, setSelectedNumCol] = useState<string>('');
  const [selectedCatCol, setSelectedCatCol] = useState<string>('');

  useEffect(() => {
    if (profile) {
      setSelectedNumCol(profile.numericalColumns[0] || '');
      setSelectedCatCol(profile.categoricalColumns[0] || profile.booleanColumns[0] || '');
    }
  }, [profile]);

  if (!profile) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <Layers className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <h2 className="text-base font-semibold text-slate-950">No dataset loaded</h2>
        <p className="text-xs text-slate-500 mt-1 mb-5">
          Upload a CSV or Excel dataset in New Analysis or open a saved report from Analysis History.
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

  const missingChartData = profile.columns
    .map((c) => ({
      name: c.name.length > 16 ? `${c.name.slice(0, 14)}…` : c.name,
      fullName: c.name,
      missingPct: c.missingPercentage,
      missingCount: c.missingCount,
    }))
    .sort((a, b) => b.missingPct - a.missingPct)
    .slice(0, 15);

  const activeNumProfile = profile.columns.find((c) => c.name === selectedNumCol);
  const activeCatProfile = profile.columns.find((c) => c.name === selectedCatCol);

  const exportProfileJson = () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${profile.fileName.replace(/\.[^/.]+$/, '')}_profile.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">
            Automatic Dataset Profile
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Deterministic statistical calculations for <strong>{profile.fileName}</strong>
            {profile.sheetName ? ` (Sheet: ${profile.sheetName})` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={exportProfileJson}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export Profile JSON
        </button>
      </div>

      {/* Dimensions & Quality Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500">Dimensions</div>
          <div className="text-xl font-bold text-slate-950 tabular-nums mt-1">
            {profile.rowCount.toLocaleString()} × {profile.columnCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {profile.totalCells.toLocaleString()} total cells
          </div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500">Data Quality Score</div>
          <div className="text-xl font-bold text-blue-900 tabular-nums mt-1">
            {profile.qualityBreakdown.overallScore} / 100
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Calculated deterministically</div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500">Missing Values</div>
          <div className="text-xl font-bold text-slate-950 tabular-nums mt-1">
            {profile.overallMissingPercentage}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {profile.totalMissingCells.toLocaleString()} empty cells
          </div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500">Duplicate Records</div>
          <div className="text-xl font-bold text-slate-950 tabular-nums mt-1">
            {profile.duplicateRowCount.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {profile.duplicatePercentage}% of rows
          </div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500">Outliers &amp; Constants</div>
          <div className="text-xl font-bold text-slate-950 tabular-nums mt-1">
            {profile.outlierSummary.totalOutlierCells.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            IQR outliers · {profile.constantColumns.length} constant col(s)
          </div>
        </div>
      </div>

      {/* Transparent Quality Score Formula */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-slate-950 mb-3 flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-800" />
          Transparent Data Quality Score Calculation
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="p-3 bg-slate-50 rounded-lg">
            <div className="text-[11px] text-slate-500">Completeness (Max 40)</div>
            <div className="text-base font-bold text-slate-900 tabular-nums">
              {profile.qualityBreakdown.completenessScore}
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg">
            <div className="text-[11px] text-slate-500">Uniqueness (Max 20)</div>
            <div className="text-base font-bold text-slate-900 tabular-nums">
              {profile.qualityBreakdown.uniquenessScore}
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg">
            <div className="text-[11px] text-slate-500">Consistency (Max 20)</div>
            <div className="text-base font-bold text-slate-900 tabular-nums">
              {profile.qualityBreakdown.consistencyScore}
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg">
            <div className="text-[11px] text-slate-500">Feature Validity (Max 20)</div>
            <div className="text-base font-bold text-slate-900 tabular-nums">
              {profile.qualityBreakdown.validityScore}
            </div>
          </div>
        </div>
        <p className="text-xs font-mono text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
          {profile.qualityBreakdown.formulaExplanation}
        </p>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Missing Value Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-950 mb-1">Missing-Value Distribution (%)</h3>
          <p className="text-xs text-slate-500 mb-4">Top columns ranked by percentage of missing cells</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={missingChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: unknown) => [`${value}%`, 'Missing']}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                />
                <Bar dataKey="missingPct" fill="#1E3A8A" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Data Type Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-950 mb-1">Column Data-Type Distribution</h3>
          <p className="text-xs text-slate-500 mb-4">Breakdown of detected feature types across {profile.columnCount} columns</p>
          <div className="h-64 grid grid-cols-1 sm:grid-cols-2 items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={profile.dataTypeDistribution}
                  dataKey="count"
                  nameKey="type"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {profile.dataTypeDistribution.map((entry, index) => (
                    <Cell key={entry.type} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2.5 text-xs">
              {profile.dataTypeDistribution.map((item, idx) => (
                <div key={item.type} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span className="text-slate-700 font-medium">{item.type}</span>
                  </div>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {item.count} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Numerical Histogram */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-950">Numerical Distribution</h3>
              <p className="text-xs text-slate-500">Histogram frequency bins</p>
            </div>
            {profile.numericalColumns.length > 0 && (
              <select
                value={selectedNumCol}
                onChange={(e) => setSelectedNumCol(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 max-w-[180px]"
              >
                {profile.numericalColumns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            )}
          </div>
          {activeNumProfile && activeNumProfile.histogram.length > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeNumProfile.histogram}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="range" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Frequency" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex items-center justify-center text-xs text-slate-500">
              No numerical columns detected in this dataset.
            </div>
          )}
        </div>

        {/* Category Frequency Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-950">Category Frequency</h3>
              <p className="text-xs text-slate-500">Top observed categories (up to 10)</p>
            </div>
            {(profile.categoricalColumns.length > 0 || profile.booleanColumns.length > 0) && (
              <select
                value={selectedCatCol}
                onChange={(e) => setSelectedCatCol(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 max-w-[180px]"
              >
                {[...profile.categoricalColumns, ...profile.booleanColumns].map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            )}
          </div>
          {activeCatProfile && activeCatProfile.topCategories.length > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeCatProfile.topCategories} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="value" width={100} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Rows" fill="#4F46E5" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex items-center justify-center text-xs text-slate-500">
              No categorical or boolean columns detected in this dataset.
            </div>
          )}
        </div>
      </div>

      {/* Correlation Heatmap */}
      {profile.correlationMatrix.columns.length >= 2 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-950">Pearson Correlation Matrix</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pairwise linear correlation coefficients (r from -1.00 to +1.00) across numerical features
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="border-collapse text-[11px] font-mono">
              <thead>
                <tr>
                  <th className="p-2 text-left text-slate-500 font-sans">Feature</th>
                  {profile.correlationMatrix.columns.map((col) => (
                    <th
                      key={col}
                      className="p-2 text-center font-medium text-slate-700 max-w-[96px] truncate"
                      title={col}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {profile.correlationMatrix.columns.map((rowCol, i) => (
                  <tr key={rowCol}>
                    <td
                      className="p-2 font-sans font-medium text-slate-700 max-w-[140px] truncate"
                      title={rowCol}
                    >
                      {rowCol}
                    </td>
                    {profile.correlationMatrix.matrix[i].map((val, j) => {
                      const style = getCorrelationCellColor(val);
                      return (
                        <td
                          key={`${rowCol}-${j}`}
                          className={`p-2 text-center tabular-nums border border-white rounded-sm ${style.bg} ${style.text}`}
                          title={`${rowCol} vs ${profile.correlationMatrix.columns[j]}: r = ${val}`}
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

      {/* Data Quality Issues & Deterministic Preprocessing Flags */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-950 mb-3 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            Detected Data Quality Findings ({profile.qualityIssues.length})
          </h3>
          {profile.qualityIssues.length === 0 ? (
            <div className="text-xs text-emerald-700 flex items-center gap-2 py-4">
              <CheckCircle2 className="w-4 h-4" />
              No major structural or missing-value anomalies detected.
            </div>
          ) : (
            <ul className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {profile.qualityIssues.map((issue, idx) => (
                <li
                  key={idx}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-start gap-2.5"
                >
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      issue.severity === 'high'
                        ? 'text-red-600'
                        : issue.severity === 'medium'
                        ? 'text-amber-600'
                        : 'text-slate-500'
                    }`}
                  />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {issue.category}
                      {issue.column ? ` — ${issue.column}` : ''}
                    </div>
                    <div className="text-slate-600 mt-0.5">{issue.description}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-950 mb-3">
            Deterministic Preprocessing Flags
          </h3>
          {profile.deterministicPreprocessingFlags.length === 0 ? (
            <p className="text-xs text-slate-500">Dataset requires minimal structural cleanup.</p>
          ) : (
            <ul className="space-y-2 text-xs text-slate-700">
              {profile.deterministicPreprocessingFlags.map((flag, idx) => (
                <li key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  {flag}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Complete Column Statistics Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-950">Column-by-Column Statistical Summary</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Applicable metrics computed for all {profile.columnCount} columns
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                <th className="py-3 px-4">Column Name</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3 text-right">Non-Null</th>
                <th className="py-3 px-3 text-right">Missing</th>
                <th className="py-3 px-3 text-right">Missing %</th>
                <th className="py-3 px-3 text-right">Unique</th>
                <th className="py-3 px-3 text-right">Mean</th>
                <th className="py-3 px-3 text-right">Median</th>
                <th className="py-3 px-3 text-right">Std Dev</th>
                <th className="py-3 px-3 text-right">Min</th>
                <th className="py-3 px-3 text-right">Max</th>
                <th className="py-3 px-4">Most Frequent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profile.columns.map((col) => (
                <tr key={col.name} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                    {col.name}
                    {col.isConstant && (
                      <span className="ml-2 text-[10px] font-medium text-amber-700">(Constant)</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{col.detectedType}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {col.nonNullCount.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {col.missingCount.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {col.missingPercentage}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {col.uniqueCount.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {col.mean !== null ? col.mean.toLocaleString() : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {col.median !== null ? col.median.toLocaleString() : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {col.stdDev !== null ? col.stdDev.toLocaleString() : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {col.min !== null ? col.min.toLocaleString() : col.minDate ?? '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {col.max !== null ? col.max.toLocaleString() : col.maxDate ?? '—'}
                  </td>
                  <td
                    className="py-2.5 px-4 text-slate-700 max-w-[180px] truncate"
                    title={col.mostFrequentValue ?? ''}
                  >
                    {col.mostFrequentValue ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
