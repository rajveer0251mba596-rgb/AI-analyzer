import { useState } from 'react';
import {
  AlertCircle,
  BrainCircuit,
  Briefcase,
  CheckCircle2,
  CheckSquare,
  Download,
  FileDown,
  FlaskConical,
  Info,
  ListChecks,
  Square,
  Target,
} from 'lucide-react';
import type { DatasetProfile, GeminiAnalysisReport } from '../../types/analytics';
import { generatePdfReport } from '../../utils/pdfReport';

interface AiRecommendationsViewProps {
  profile: DatasetProfile | null;
  report: GeminiAnalysisReport | null;
  selectedObjective: string;
  businessContext?: string;
  analystName?: string;
  onGoToUpload: () => void;
  onCompareAlgorithms: () => void;
}

type SubTab = 'objectives' | 'statistical' | 'insights' | 'preprocessing';

export function AiRecommendationsView({
  profile,
  report,
  selectedObjective,
  businessContext,
  analystName,
  onGoToUpload,
  onCompareAlgorithms,
}: AiRecommendationsViewProps) {
  const [activeTab, setActiveTab] = useState<SubTab>('objectives');
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  if (!profile || !report) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <BrainCircuit className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <h2 className="text-base font-semibold text-slate-950">No AI analysis generated yet</h2>
        <p className="text-xs text-slate-500 mt-1 mb-5 max-w-md mx-auto">
          Upload a dataset in New Analysis and run the Gemini Analytical Advisor to inspect objectives, ranked ML algorithms, statistical tests, and executive business insights.
        </p>
        <button
          type="button"
          onClick={onGoToUpload}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-950 cursor-pointer"
        >
          Start New Analysis
        </button>
      </div>
    );
  }

  const exportFullJson = () => {
    const payload = {
      dataset: profile.fileName,
      selectedObjective,
      businessContext,
      generatedAt: new Date().toISOString(),
      profile,
      recommendations: report,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DataMind_AI_Analysis_${profile.fileName.replace(/\.[^/.]+$/, '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleCheck = (idx: number) => {
    setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">
            AI Analytical Recommendations
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Dynamic Gemini assessment for <strong>{profile.fileName}</strong> ·{' '}
            {report.dataset_understanding.domain_guess}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCompareAlgorithms}
            className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            Compare Algorithms
          </button>
          <button
            type="button"
            onClick={exportFullJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() =>
              generatePdfReport({
                profile,
                report,
                selectedObjective,
                businessContext,
                analystName,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-950 cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            Download PDF Report
          </button>
        </div>
      </div>

      {/* Advisory Transparency Banner */}
      <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl flex items-start gap-3 text-xs text-blue-950">
        <Info className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
        <div>
          <strong>Pre-Training Advisory Guidance:</strong> All algorithm rankings, suitability assessments, and business insights below are derived dynamically from your dataset’s deterministic profile and schema. They represent analytical recommendations prior to model training, not post-training accuracy percentages.
        </div>
      </div>

      {/* Dataset Understanding Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-950">Dataset Understanding</h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {report.dataset_understanding.rows.toLocaleString()} rows ·{' '}
            {report.dataset_understanding.columns} columns · Preference: {selectedObjective}
          </span>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          {report.dataset_understanding.summary}
        </p>
        {report.dataset_understanding.data_quality_observations.length > 0 && (
          <div className="pt-3 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-800 mb-2">Key Data Quality Observations</div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-600">
              {report.dataset_understanding.data_quality_observations.map((obs, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-blue-800 font-bold">·</span>
                  <span>{obs}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Section Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('objectives')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'objectives' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          Objectives &amp; ML Models ({report.analytical_objectives.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('statistical')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'statistical' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FlaskConical className="w-3.5 h-3.5" />
          Statistical Techniques ({report.statistical_techniques.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('insights')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'insights' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          Business Insights ({report.business_insights.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('preprocessing')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'preprocessing' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5" />
          Preprocessing Checklist ({report.preprocessing_recommendations.length})
        </button>
      </div>

      {/* Tab 1: Analytical Objectives & Ranked ML Algorithms */}
      {activeTab === 'objectives' && (
        <div className="space-y-8">
          {report.analytical_objectives.map((obj, oIdx) => (
            <div key={oIdx} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-6 border-b border-slate-200 bg-slate-50/70">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                  <div className="text-xs font-semibold text-blue-900">
                    Objective 0{oIdx + 1} · {obj.task_category}
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium">
                    {obj.is_feasible ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Feasible Task
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Constrained Feasibility
                      </span>
                    )}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-950">{obj.objective}</h3>
                <p className="text-sm text-slate-600 mt-1.5">{obj.business_problem}</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 pt-4 border-t border-slate-200 text-xs">
                  <div>
                    <div className="font-semibold text-slate-500 mb-1">Target Variable</div>
                    <div className="font-mono font-semibold text-slate-950">
                      {obj.target_variable ? obj.target_variable : 'None (No target forced)'}
                    </div>
                    <div className="text-slate-600 mt-1">{obj.target_rationale}</div>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-500 mb-1">Recommended Input Features</div>
                    <div className="text-slate-800 leading-relaxed">
                      {obj.input_variables.length > 0
                        ? obj.input_variables.join(', ')
                        : 'Exploratory / unsupervised schema features'}
                    </div>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-500 mb-1">Best-Suited Algorithm</div>
                    <div className="text-sm font-bold text-blue-900">{obj.best_algorithm}</div>
                    <div className="text-slate-600 mt-1">{obj.feasibility_note}</div>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div className="text-xs text-slate-700 leading-relaxed">
                  <strong>Analytical Approach &amp; Suitability:</strong> {obj.approach} — {obj.justification}
                </div>

                {/* Ranked Algorithms List */}
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold text-slate-950">
                    Ranked Algorithm Recommendations
                  </h4>
                  {obj.ranked_algorithms.map((alg) => (
                    <div
                      key={`${obj.objective}-${alg.name}-${alg.rank}`}
                      className={`p-5 rounded-xl border ${
                        alg.rank === 1
                          ? 'border-blue-900/40 bg-blue-50/25'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            Rank #{alg.rank}
                          </span>
                          <h5 className="text-base font-bold text-slate-950">{alg.name}</h5>
                          {alg.rank === 1 && (
                            <span className="text-xs font-semibold text-blue-900">
                              · Recommended Primary Choice
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          Suitability: <strong className="text-slate-900">{alg.suitability_level}</strong> ·
                          Interpretability: <strong className="text-slate-900">{alg.interpretability}</strong> ·
                          Complexity: <strong className="text-slate-900">{alg.computational_complexity}</strong>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed mb-3">
                        <strong>Why it matches this dataset:</strong> {alg.why_matches_dataset} {alg.suitability}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs pt-3 border-t border-slate-200/80">
                        <div>
                          <div className="font-semibold text-slate-800 mb-1">Advantages</div>
                          <ul className="space-y-1 text-slate-600">
                            {alg.advantages.map((adv, idx) => (
                              <li key={idx}>• {adv}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="font-semibold text-slate-800 mb-1">Disadvantages &amp; Risks</div>
                          <ul className="space-y-1 text-slate-600">
                            {alg.limitations.map((lim, idx) => (
                              <li key={idx}>• {lim}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="font-semibold text-slate-800 mb-1">Preprocessing Needed</div>
                          <ul className="space-y-1 text-slate-600">
                            {alg.preprocessing.map((pre, idx) => (
                              <li key={idx}>• {pre}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="font-semibold text-slate-800 mb-1">Evaluation Metrics &amp; Use</div>
                          <div className="text-slate-700 font-medium mb-1">
                            {alg.evaluation_metrics.join(', ')}
                          </div>
                          <div className="text-slate-600">{alg.business_application}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Business Application, Outcomes & Limitations */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-200 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900 mb-1">Business Application</div>
                    <p className="text-slate-600 leading-relaxed">{obj.business_application}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 mb-1">Expected Outcomes</div>
                    <ul className="space-y-1 text-slate-600">
                      {obj.expected_outcomes.map((o, i) => (
                        <li key={i}>• {o}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 mb-1">Task Limitations</div>
                    <ul className="space-y-1 text-slate-600">
                      {obj.limitations.map((l, i) => (
                        <li key={i}>• {l}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Statistical & Analytical Techniques */}
      {activeTab === 'statistical' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {report.statistical_techniques.map((tech, idx) => (
            <div key={idx} className="p-6 bg-white border border-slate-200 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-950">{tech.name}</h3>
                <span className="text-xs font-medium text-blue-900">{tech.category}</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                <strong>Purpose:</strong> {tech.purpose}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong>When to use:</strong> {tech.when_to_use}
              </p>
              <p className="text-xs text-slate-600">
                <strong>Applicable Columns:</strong>{' '}
                <span className="font-mono">{tech.applicable_columns.join(', ') || 'Dataset-wide'}</span>
              </p>
              <p className="text-xs text-slate-700 pt-2 border-t border-slate-100">
                <strong>Expected Insight:</strong> {tech.expected_insight}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Business Intelligence & Insights */}
      {activeTab === 'insights' && (
        <div className="space-y-4">
          {report.business_insights.map((insight, idx) => (
            <div key={idx} className="p-6 bg-white border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-950">{insight.title}</h3>
                <span className="text-xs font-medium text-slate-500">{insight.domain}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="font-semibold text-slate-800 mb-1">What the Dataset Reveals</div>
                  <p className="text-slate-600 leading-relaxed">{insight.finding}</p>
                </div>
                <div>
                  <div className="font-semibold text-slate-800 mb-1">Management Implication</div>
                  <p className="text-slate-600 leading-relaxed">{insight.management_implication}</p>
                </div>
                <div>
                  <div className="font-semibold text-slate-800 mb-1">Practical Implementation</div>
                  <p className="text-slate-600 leading-relaxed">{insight.action_item}</p>
                </div>
                <div>
                  <div className="font-semibold text-slate-800 mb-1">Expected Business Outcome</div>
                  <p className="text-slate-600 leading-relaxed">{insight.expected_outcome}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Preprocessing Checklist */}
      {activeTab === 'preprocessing' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {report.preprocessing_recommendations.map((item, idx) => {
            const checked = Boolean(checkedSteps[idx]);
            return (
              <div
                key={idx}
                onClick={() => toggleCheck(idx)}
                className="p-5 flex items-start gap-3.5 hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                {checked ? (
                  <CheckSquare className="w-5 h-5 text-blue-900 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`text-sm font-semibold ${
                        checked ? 'line-through text-slate-400' : 'text-slate-950'
                      }`}
                    >
                      {item.step}
                    </div>
                    <div className="text-xs text-slate-500">
                      <span
                        className={`font-semibold ${
                          item.priority === 'Essential'
                            ? 'text-red-700'
                            : item.priority === 'Recommended'
                            ? 'text-blue-800'
                            : 'text-slate-600'
                        }`}
                      >
                        {item.priority}
                      </span>{' '}
                      · {item.category}
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 mt-1">{item.action}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    <strong>Rationale:</strong> {item.rationale} ·{' '}
                    <strong>Columns:</strong>{' '}
                    <span className="font-mono">{item.target_columns.join(', ') || 'Dataset-wide'}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Final Recommendation Box */}
      <div className="p-6 bg-slate-950 text-slate-100 rounded-xl space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-blue-300">
          Executive Final Recommendation
        </div>
        <p className="text-sm leading-relaxed text-slate-200">{report.final_recommendation}</p>
      </div>
    </div>
  );
}
