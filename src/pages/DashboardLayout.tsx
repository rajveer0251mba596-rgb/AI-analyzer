import { useEffect, useState } from 'react';
import {
  BarChart3,
  BrainCircuit,
  GitCompare,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { AiRecommendationsView } from '../components/dashboard/AiRecommendationsView';
import { AlgorithmComparisonView } from '../components/dashboard/AlgorithmComparisonView';
import { AnalysisHistoryView } from '../components/dashboard/AnalysisHistoryView';
import { DatasetProfileView } from '../components/dashboard/DatasetProfileView';
import { NewAnalysisView } from '../components/dashboard/NewAnalysisView';
import { OverviewView } from '../components/dashboard/OverviewView';
import { SettingsView } from '../components/dashboard/SettingsView';
import { useAuth } from '../context/AuthContext';
import {
  deleteUserAnalysis,
  listUserAnalyses,
  saveAnalysisRecord,
} from '../services/firestoreService';
import type {
  DatasetProfile,
  GeminiAnalysisReport,
  ParsedDataset,
  StoredAnalysisRecord,
} from '../types/analytics';

export type DashboardTab =
  | 'overview'
  | 'new-analysis'
  | 'profile'
  | 'recommendations'
  | 'comparison'
  | 'history'
  | 'settings';

interface DashboardLayoutProps {
  onBackToLanding: () => void;
  onLoggedOut: () => void;
}

const NAV_ITEMS: { id: DashboardTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'new-analysis', label: 'New Analysis', icon: PlusCircle },
  { id: 'profile', label: 'Dataset Profile', icon: BarChart3 },
  { id: 'recommendations', label: 'AI Recommendations', icon: BrainCircuit },
  { id: 'comparison', label: 'Algorithm Comparison', icon: GitCompare },
  { id: 'history', label: 'Analysis History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function DashboardLayout({ onBackToLanding, onLoggedOut }: DashboardLayoutProps) {
  const { user, profile, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Active workspace dataset & AI report
  const [parsedDataset, setParsedDataset] = useState<ParsedDataset | null>(null);
  const [activeProfile, setActiveProfile] = useState<DatasetProfile | null>(null);
  const [activeReport, setActiveReport] = useState<GeminiAnalysisReport | null>(null);
  const [selectedObjective, setSelectedObjective] = useState<string>('I am not sure – Let AI decide.');
  const [businessContext, setBusinessContext] = useState<string>('');
  const [saveSampleRows, setSaveSampleRows] = useState<boolean>(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Saved history from Firestore
  const [history, setHistory] = useState<StoredAnalysisRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const fetchHistory = async () => {
    if (!user) return;
    setHistoryLoading(true);
    try {
      const records = await listUserAnalyses(user.uid);
      setHistory(records);
    } catch (err) {
      console.error('Failed to load analysis history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    void fetchHistory();
  }, [user?.uid]);

  const handleDatasetParsed = (dataset: ParsedDataset) => {
    setParsedDataset(dataset);
    setActiveProfile(dataset.profile);
    setActiveReport(null);
    setAnalysisError(null);
    setStatusBanner(null);
  };

  const handleClearDataset = () => {
    setParsedDataset(null);
    setActiveProfile(null);
    setActiveReport(null);
    setAnalysisError(null);
    setStatusBanner(null);
  };

  const handleRunAiAnalysis = async () => {
    if (!parsedDataset || !user) return;
    setAnalyzing(true);
    setAnalysisError(null);
    setStatusBanner(null);

    try {
      const sampleRows = parsedDataset.rows.slice(0, 12);
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: parsedDataset.profile,
          objectivePreference: selectedObjective,
          businessContext,
          sampleRows,
        }),
      });

      const payload = (await response.json()) as { report?: GeminiAnalysisReport; error?: string };
      if (!response.ok || !payload.report) {
        throw new Error(payload.error || 'Gemini API failed to generate recommendations.');
      }

      setActiveProfile(parsedDataset.profile);
      setActiveReport(payload.report);

      // Persist analysis metadata & AI recommendations to Firestore
      try {
        const saved = await saveAnalysisRecord({
          user,
          profile: parsedDataset.profile,
          aiReport: payload.report,
          selectedObjective,
          businessContext,
          saveSampleRows,
          sampleRows: parsedDataset.rows.slice(0, 20),
        });
        setHistory((prev) => [saved, ...prev]);
        setStatusBanner('Analysis complete and saved to your private Firestore history.');
      } catch (saveErr) {
        console.error('Warning: analysis generated but history save failed:', saveErr);
        setStatusBanner(
          'Analysis generated successfully (note: could not persist to history — check Firestore rules).'
        );
      }

      setActiveTab('recommendations');
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unexpected error during AI analysis.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleOpenRecord = (record: StoredAnalysisRecord) => {
    setParsedDataset(null);
    setActiveProfile(record.profileSummary);
    setActiveReport(record.aiReport);
    setSelectedObjective(record.selectedObjective);
    setBusinessContext(record.businessContext || '');
    setStatusBanner(`Viewing archived analysis for ${record.fileName} (${new Date(record.createdAtIso).toLocaleDateString()})`);
    setActiveTab('recommendations');
  };

  const handleDeleteRecord = async (id: string) => {
    if (!user) return;
    await deleteUserAnalysis(user.uid, id);
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleLogout = async () => {
    await logout();
    onLoggedOut();
  };

  const displayName = profile?.fullName || user?.displayName || user?.email?.split('@')[0] || 'Analyst';
  const displayEmail = user?.email || profile?.email || '';
  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Overview';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-slate-950 text-slate-200">
      <div className="px-5 py-5 border-b border-slate-800 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToLanding}
          className="cursor-pointer focus:outline-none"
        >
          <BrandLogo theme="dark" size="sm" />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden text-slate-400 hover:text-white cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-blue-900/60 text-white'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <div className="pt-3 mt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-red-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </nav>

      <div className="px-5 py-4 border-t border-slate-800 bg-slate-900/60">
        <div className="text-xs font-semibold text-white truncate">{displayName}</div>
        <div className="text-[11px] text-slate-400 truncate mt-0.5">{displayEmail}</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-full h-full z-10">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract for SaaS Dashboard */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 flex items-center gap-2 truncate">
              <span>Workspace</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-slate-950 truncate">{activeNavLabel}</span>
              {activeProfile && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline">
                    ·
                  </span>
                  <span className="hidden sm:inline text-xs text-slate-500 truncate max-w-[220px]">
                    {activeProfile.fileName}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeTab !== 'new-analysis' && (
              <button
                type="button"
                onClick={() => setActiveTab('new-analysis')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                New Analysis
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {statusBanner && (
            <div className="mb-6 px-4 py-3 rounded-lg bg-slate-900 text-white text-xs flex items-center justify-between gap-4">
              <span>{statusBanner}</span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewView
              userName={displayName}
              history={history}
              historyLoading={historyLoading}
              onStartNewAnalysis={() => setActiveTab('new-analysis')}
              onOpenRecord={handleOpenRecord}
              onNavigateHistory={() => setActiveTab('history')}
            />
          )}

          {activeTab === 'new-analysis' && (
            <NewAnalysisView
              parsedDataset={parsedDataset}
              selectedObjective={selectedObjective}
              businessContext={businessContext}
              saveSampleRows={saveSampleRows}
              analyzing={analyzing}
              analysisError={analysisError}
              onDatasetParsed={handleDatasetParsed}
              onClearDataset={handleClearDataset}
              onObjectiveChange={setSelectedObjective}
              onBusinessContextChange={setBusinessContext}
              onSaveSampleRowsChange={setSaveSampleRows}
              onRunAiAnalysis={() => void handleRunAiAnalysis()}
              onViewProfile={() => setActiveTab('profile')}
            />
          )}

          {activeTab === 'profile' && (
            <DatasetProfileView
              profile={activeProfile}
              onGoToUpload={() => setActiveTab('new-analysis')}
            />
          )}

          {activeTab === 'recommendations' && (
            <AiRecommendationsView
              profile={activeProfile}
              report={activeReport}
              selectedObjective={selectedObjective}
              businessContext={businessContext}
              analystName={displayName}
              onGoToUpload={() => setActiveTab('new-analysis')}
              onCompareAlgorithms={() => setActiveTab('comparison')}
            />
          )}

          {activeTab === 'comparison' && (
            <AlgorithmComparisonView
              profile={activeProfile}
              report={activeReport}
              onGoToUpload={() => setActiveTab('new-analysis')}
            />
          )}

          {activeTab === 'history' && (
            <AnalysisHistoryView
              history={history}
              loading={historyLoading}
              onOpenRecord={handleOpenRecord}
              onDeleteRecord={handleDeleteRecord}
              onStartNewAnalysis={() => setActiveTab('new-analysis')}
            />
          )}

          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>
    </div>
  );
}
