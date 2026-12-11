import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  FileText,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

interface LandingPageProps {
  onNavigate: (route: 'login' | 'register' | 'dashboard') => void;
  isAuthenticated: boolean;
}

export function LandingPage({ onNavigate, isAuthenticated }: LandingPageProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [engineImgError, setEngineImgError] = useState(false);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
          >
            <BrandLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#formats" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              File Formats
            </a>
            <a href="#ai-advisor" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              AI Advisor
            </a>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Log In
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'register')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-slate-50 via-white to-white">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-800 mb-4">
                Enterprise Data Profiling &amp; Machine Learning Advisory
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-950 leading-[1.08] mb-6"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Turn Your Data Into Intelligent Business Decisions.
              </h1>
              <p className="text-base lg:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                Upload any previously unseen CSV or Excel dataset. DataMind AI runs full deterministic statistical profiling in seconds, detects realistic analytical objectives, and delivers ranked machine learning and executive recommendations powered by Google Gemini.
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-10">
                <button
                  type="button"
                  onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'register')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAuthenticated ? 'Go to Workspace' : 'Get Started Free'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sign In to Account
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-200 max-w-xl">
                <div>
                  <div className="text-xl font-bold text-slate-950 tabular-nums">16 Checks</div>
                  <div className="text-xs text-slate-500 mt-1">Automated Data Quality Audit</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-slate-950 tabular-nums">Unconstrained</div>
                  <div className="text-xs text-slate-500 mt-1">Dynamic ML Model Selection</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-slate-950 tabular-nums">15-Section</div>
                  <div className="text-xs text-slate-500 mt-1">Executive PDF Report</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-stretch">
              <div className="w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[320px] flex items-center justify-center">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_analytics_workspace_1797007479523.jpg"
                    alt="Executive analytics workspace displaying trend waveforms"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full p-10 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 flex flex-col justify-between text-white">
                    <BrainCircuit className="w-10 h-10 text-blue-300" />
                    <div>
                      <div className="text-lg font-semibold">DataMind AI Advisory Workspace</div>
                      <p className="text-sm text-slate-300 mt-1">
                        Automated statistical profiling, correlation heatmaps, and Gemini-powered algorithm selection.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Main Features */}
        <section id="features" className="py-20 bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-14">
              <h2 className="text-3xl font-bold tracking-tight text-slate-950 mb-4" style={{ textWrap: 'balance' }}>
                Built for Real Datasets, Not Canned Demos
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Every statistic is computed deterministically from your uploaded file, then evaluated by Gemini to recommend honest analytical objectives and production-ready algorithms.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 p-8 rounded-xl border border-slate-200 bg-slate-50/70">
                <BarChart3 className="w-6 h-6 text-blue-900 mb-4" />
                <h3 className="text-lg font-semibold text-slate-950 mb-2">
                  Deterministic 16-Point Statistical Profiling
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-5">
                  Reads every row and column of CSV, XLS, and XLSX workbooks client-side. Detects numerical, categorical, date/time, boolean, and free-text types, exact missing-value percentages, duplicate rows, constant features, IQR outliers, mixed formatting, and Pearson correlations—calculating a transparent 0–100 Data Quality Score.
                </p>
                <div className="text-xs text-slate-500 flex flex-wrap gap-3">
                  <span>Mean &amp; Median</span>
                  <span aria-hidden="true">·</span>
                  <span>Standard Deviation</span>
                  <span aria-hidden="true">·</span>
                  <span>IQR Outlier Bounds</span>
                  <span aria-hidden="true">·</span>
                  <span>Correlation Matrix</span>
                </div>
              </div>

              <div className="md:col-span-5 p-8 rounded-xl border border-slate-200 bg-white">
                <BrainCircuit className="w-6 h-6 text-indigo-900 mb-4" />
                <h3 className="text-lg font-semibold text-slate-950 mb-2">
                  Unconstrained ML Algorithm Ranking
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Recommends the right algorithms across regression, classification, clustering, anomaly detection, and time-series forecasting based on dataset size, nonlinearity, missingness, and interpretability—never forcing an unsuitable target variable.
                </p>
              </div>

              <div className="md:col-span-4 p-8 rounded-xl border border-slate-200 bg-white">
                <Layers className="w-6 h-6 text-blue-900 mb-4" />
                <h3 className="text-lg font-semibold text-slate-950 mb-2">
                  Interactive Visual Diagnostics
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Explore missing-value charts, data-type breakdowns, numerical histograms, category frequency bars, and correlation heatmaps dynamically generated from your data.
                </p>
              </div>

              <div className="md:col-span-4 p-8 rounded-xl border border-slate-200 bg-white">
                <FileText className="w-6 h-6 text-blue-900 mb-4" />
                <h3 className="text-lg font-semibold text-slate-950 mb-2">
                  15-Section Executive PDF Reports
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Export a complete academic and boardroom-ready PDF covering dataset structure, profiling tables, ranked ML algorithms, preprocessing checklists, and business ROI insights.
                </p>
              </div>

              <div className="md:col-span-4 p-8 rounded-xl border border-slate-200 bg-white">
                <ShieldCheck className="w-6 h-6 text-blue-900 mb-4" />
                <h3 className="text-lg font-semibold text-slate-950 mb-2">
                  Private History &amp; Secure Auth
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Protected by Firebase Authentication and owner-isolated Cloud Firestore rules. Raw datasets remain in your browser unless you explicitly opt to store a 20-row sample preview.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-20 bg-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-14">
              <h2 className="text-3xl font-bold tracking-tight text-slate-950 mb-4">
                How DataMind AI Works
              </h2>
              <p className="text-base text-slate-600">
                From raw spreadsheet to ranked machine learning strategy in four structured steps.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  step: '01. Upload Dataset',
                  desc: 'Drag and drop CSV, XLS, or XLSX files. Select specific Excel sheets and inspect all records through a paginated data explorer.',
                },
                {
                  step: '02. Automated Profiling',
                  desc: 'Client-side statistical engine inspects every cell for types, distributions, outliers, duplicates, format conflicts, and correlations.',
                },
                {
                  step: '03. AI Objective & ML Selection',
                  desc: 'Specify your business goal or let Gemini autonomously discover feasible supervised, unsupervised, or time-series objectives and rank algorithms.',
                },
                {
                  step: '04. Executive Report & History',
                  desc: 'Compare algorithms side by side, review MBA-grade management insights, export a 15-section PDF report, and revisit past runs in History.',
                },
              ].map((item) => (
                <div key={item.step} className="p-6 rounded-xl bg-white border border-slate-200">
                  <h3 className="text-base font-bold text-slate-950 mb-3">{item.step}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Supported Formats & AI Advisor Architecture */}
        <section id="formats" className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6" id="ai-advisor">
              <h2 className="text-3xl font-bold tracking-tight text-slate-950 mb-4" style={{ textWrap: 'balance' }}>
                Supported Formats &amp; Transparent AI Architecture
              </h2>
              <p className="text-base text-slate-600 leading-relaxed mb-6">
                Rather than transmitting bulky raw spreadsheets or fabricating benchmark accuracy scores, DataMind AI pairs exact client-side statistical computation with server-side Gemini reasoning.
              </p>

              <div className="space-y-4 mb-8">
                <div className="flex items-start gap-3">
                  <FileSpreadsheet className="w-5 h-5 text-blue-900 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">CSV, XLS &amp; XLSX Support</div>
                    <div className="text-sm text-slate-600">
                      Parsed directly in-browser with PapaParse and SheetJS, supporting multi-sheet Excel workbooks up to 25 MB.
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Database className="w-5 h-5 text-blue-900 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">Privacy-First Data Minimization</div>
                    <div className="text-sm text-slate-600">
                      Only the compact statistical summary and up to 12 representative sample rows are sent to the server-side Gemini endpoint.
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-blue-900 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">No Fabricated Performance Metrics</div>
                    <div className="text-sm text-slate-600">
                      Every recommendation clearly states it is pre-training analytical guidance and explains if a dataset lacks a viable prediction target.
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'register')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-950 transition-colors cursor-pointer"
              >
                {isAuthenticated ? 'Launch Analytics Workspace' : 'Create Free Account'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-[4/3] flex items-center justify-center">
                {!engineImgError ? (
                  <img
                    src="/src/assets/images/advisor_engine_visual_1797007481997.jpg"
                    alt="Layered glass architecture representing multi-stage statistical and AI advisory pipeline"
                    referrerPolicy="no-referrer"
                    onError={() => setEngineImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="p-10 text-center text-slate-600">
                    <BrainCircuit className="w-12 h-12 text-blue-900 mx-auto mb-3" />
                    <div className="font-semibold text-slate-900">Gemini Analytical Reasoning Engine</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <BrandLogo theme="dark" size="sm" />
            <p className="text-xs text-slate-400 mt-2">
              Turn Your Data Into Intelligent Business Decisions · MBA Entrepreneurship &amp; Innovation Analytics Project
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              Workflow
            </a>
            <a href="#formats" className="hover:text-white transition-colors">
              Supported Formats
            </a>
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'login')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {isAuthenticated ? 'Dashboard' : 'Sign In'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
