import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Cpu,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sigma,
  UploadCloud,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { requestGeminiAnalysis } from '../../services/aiService';
import {
  deleteUserAnalysis,
  listUserAnalyses,
  saveAnalysisRecord,
} from '../../services/firestoreService';
import type {
  DashboardSection,
  DatasetProfile,
  GeminiAnalysisResult,
  ParsedDataset,
  SavedAnalysisDoc,
  UserObjectiveOverrides,
} from '../../types/analytics';
import { profileDataset } from '../../utils/dataProfiler';
import { DashboardHome } from './DashboardHome';
import { HistoryView } from './HistoryView';
import { InsightsView } from './InsightsView';
import { ProfileView, SettingsView } from './ProfileSettingsViews';
import { ProfilingView } from './ProfilingView';
import { RecommendationsView } from './RecommendationsView';
import { ReportsView } from './ReportsView';
import { StatisticalView } from './StatisticalView';
import { UploadView } from './UploadView';

interface NavItem {
  id: DashboardSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Dataset', icon: UploadCloud },
  { id: 'profiling', label: 'Data Profiling', icon: BarChart3 },
  { id: 'recommendations', label: 'AI Recommendations', icon: Cpu },
  { id: 'statistical', label: 'Statistical Analysis', icon: Sigma },
  { id: 'insights', label: 'Business Insights', icon: Briefcase },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'history', label: 'Analysis History', icon: History },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function DashboardShell() {
  const { user, profile: userProfile, saveProfileUpdates, logout } = useAuth();
  const [activeSection, setActiveSection] = useState<DashboardSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Settings state (hydrated from Firestore user profile)
  const [maxFileSizeMb, setMaxFileSizeMb] = useState<number>(userProfile?.defaultMaxFileMb ?? 25);
  const [maxRowsToProcess, setMaxRowsToProcess] = useState<number>(50000);
  const [aiSampleRows, setAiSampleRows] = useState<number>(userProfile?.defaultAiSampleRows ?? 12);
  const [consentGiven, setConsentGiven] = useState<boolean>(userProfile?.geminiConsentGiven ?? false);

  useEffect(() => {
    if (userProfile) {
      if (userProfile.defaultMaxFileMb !== undefined) setMaxFileSizeMb(userProfile.defaultMaxFileMb);
      if (userProfile.defaultAiSampleRows !== undefined) setAiSampleRows(userProfile.defaultAiSampleRows);
      if (userProfile.geminiConsentGiven !== undefined) setConsentGiven(userProfile.geminiConsentGiven);
    }
  }, [userProfile]);

  // Active dataset & profiling state
  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [datasetProfile, setDatasetProfile] = useState<DatasetProfile | null>(null);
  const [overrides, setOverrides] = useState<UserObjectiveOverrides>({});

  // Gemini state
  const [aiResult, setAiResult] = useState<GeminiAnalysisResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // History state
  const [historyItems, setHistoryItems] = useState<SavedAnalysisDoc[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);
  const [savedAnalysisId, setSavedAnalysisId] = useState<string | null>(null);

  // Toast notification
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    setHistoryLoading(true);
    try {
      const list = await listUserAnalyses(user.uid);
      setHistoryItems(list);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to load analysis history.');
    } finally {
      setHistoryLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleDatasetLoaded = (parsed: ParsedDataset, file: File | null) => {
    const computed = profileDataset(parsed);
    setDataset(parsed);
    setRawFile(file);
    setDatasetProfile(computed);
    setAiResult(null);
    setAiError(null);
    setSavedAnalysisId(null);
    setOverrides({});
    showToast(
      'success',
      `Profiled ${parsed.fileName}: ${computed.overview.rowCount.toLocaleString()} rows across ${computed.overview.columnCount} columns.`
    );
  };

  const handleConsentChange = async (nextConsent: boolean) => {
    setConsentGiven(nextConsent);
    try {
      await saveProfileUpdates({ geminiConsentGiven: nextConsent });
    } catch {
      // Keep local consent active even if profile sync fails momentarily
    }
  };

  const handleRunAiAnalysis = async (customOverrides?: UserObjectiveOverrides) => {
    if (!dataset || !datasetProfile) {
      showToast('error', 'Upload a dataset or reopen an active dataset before running AI analysis.');
      return;
    }
    if (!consentGiven) {
      showToast('error', 'Please accept the Gemini data processing disclosure first.');
      return;
    }

    setAiLoading(true);
    setAiError(null);
    setSavedAnalysisId(null);
    try {
      const result = await requestGeminiAnalysis({
        dataset,
        profile: datasetProfile,
        sampleRowLimit: aiSampleRows,
        consentConfirmed: consentGiven,
        overrides: customOverrides ?? overrides,
      });
      setAiResult(result);
      showToast('success', 'Gemini AI recommendations generated successfully.');
      if (activeSection === 'upload') {
        setActiveSection('recommendations');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gemini AI request failed.';
      setAiError(msg);
      showToast('error', msg);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveToCloud = async () => {
    if (!user || !datasetProfile || !aiResult) return;
    setSavingCloud(true);
    try {
      const compactColumns = datasetProfile.columns.map(({ histogram: _hist, ...rest }) => rest);
      const saved = await saveAnalysisRecord(user.uid, {
        datasetName: datasetProfile.overview.fileName,
        fileFormat: datasetProfile.overview.fileFormat,
        rowCount: datasetProfile.overview.rowCount,
        columnCount: datasetProfile.overview.columnCount,
        completenessPct: datasetProfile.overview.completenessPct,
        selectedObjective: aiResult.objectives[0]?.objectiveName,
        selectedTarget: aiResult.objectives[0]?.potentialTargetVariable ?? undefined,
        profileSummary: {
          overview: datasetProfile.overview,
          columns: compactColumns,
          qualityIssues: datasetProfile.qualityIssues.slice(0, 40),
          preprocessing: datasetProfile.preprocessing.slice(0, 40),
          correlationMatrix: datasetProfile.correlationMatrix,
        },
        recommendations: {
          datasetDomainSummary: aiResult.datasetDomainSummary,
          samplingDisclosure: aiResult.samplingDisclosure,
          objectives: aiResult.objectives,
        },
        statisticalAnalysis: {
          items: aiResult.statisticalAnalysis,
        },
        businessInsights: {
          items: aiResult.businessInsights,
        },
      });
      setSavedAnalysisId(saved.id);
      setHistoryItems((prev) => [saved, ...prev]);
      showToast('success', 'Analysis summary saved to your Firestore history.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save analysis summary.');
    } finally {
      setSavingCloud(false);
    }
  };

  const handleOpenSavedAnalysis = (item: SavedAnalysisDoc) => {
    const corrCols = item.profileSummary.correlationMatrix?.columns ?? [];
    const corrMat = item.profileSummary.correlationMatrix?.matrix ?? [];
    const correlations: DatasetProfile['correlations'] = [];
    for (let i = 0; i < corrCols.length; i++) {
      for (let j = i + 1; j < corrCols.length; j++) {
        const val = corrMat[i]?.[j] ?? 0;
        correlations.push({
          colA: corrCols[i],
          colB: corrCols[j],
          pearsonR: val,
          spearmanRho: val,
        });
      }
    }

    setDataset(null);
    setRawFile(null);
    setDatasetProfile({
      overview: item.profileSummary.overview,
      columns: item.profileSummary.columns,
      qualityIssues: item.profileSummary.qualityIssues ?? [],
      preprocessing: item.profileSummary.preprocessing ?? [],
      correlations,
      correlationMatrix: item.profileSummary.correlationMatrix ?? { columns: [], matrix: [] },
      heuristicObjectives: [],
    });
    setAiResult({
      datasetDomainSummary: item.recommendations.datasetDomainSummary,
      samplingDisclosure: item.recommendations.samplingDisclosure,
      objectives: item.recommendations.objectives ?? [],
      statisticalAnalysis: item.statisticalAnalysis?.items ?? [],
      businessInsights: item.businessInsights?.items ?? [],
    });
    setAiError(null);
    setSavedAnalysisId(item.id);
    setActiveSection('recommendations');
    showToast('success', `Reopened saved report for ${item.datasetName}.`);
  };

  const handleDeleteSavedAnalysis = async (analysisId: string) => {
    if (!user) return;
    await deleteUserAnalysis(user.uid, analysisId);
    setHistoryItems((prev) => prev.filter((i) => i.id !== analysisId));
    if (savedAnalysisId === analysisId) setSavedAnalysisId(null);
    showToast('success', 'Analysis deleted from history.');
  };

  const handleUpdateSettings = async (next: {
    maxFileSizeMb: number;
    maxRowsToProcess: number;
    aiSampleRows: number;
    consentGiven: boolean;
  }) => {
    setMaxFileSizeMb(next.maxFileSizeMb);
    setMaxRowsToProcess(next.maxRowsToProcess);
    setAiSampleRows(next.aiSampleRows);
    setConsentGiven(next.consentGiven);
    await saveProfileUpdates({
      defaultMaxFileMb: next.maxFileSizeMb,
      defaultAiSampleRows: next.aiSampleRows,
      geminiConsentGiven: next.consentGiven,
    });
  };

  const currentNavLabel = NAV_ITEMS.find((n) => n.id === activeSection)?.label ?? 'Dashboard';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#080E1A] border-r border-slate-800/90">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/90 shrink-0">
        <span className="font-display text-lg font-bold tracking-tight text-white">Businesslytics</span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800/90 shrink-0">
        <div className="px-3 py-2 mb-2">
          <p className="text-xs font-semibold text-white truncate">
            {userProfile?.name || user?.displayName || 'Analyst'}
          </p>
          <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-950/50 hover:text-rose-200 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B1221] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{SidebarContent}</div>
          <div
            className="flex-1 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Workspace Top Bar */}
        <header className="h-16 px-4 sm:px-8 border-b border-slate-800/80 bg-[#0B1221]/95 backdrop-blur sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs truncate">
              <span className="text-slate-400">Workspace</span>
              <span className="text-slate-600">/</span>
              <span className="font-semibold text-white">{currentNavLabel}</span>
              {datasetProfile && (
                <>
                  <span className="text-slate-600 hidden sm:inline">·</span>
                  <span className="text-slate-400 font-mono-tabular hidden sm:inline truncate max-w-[220px]">
                    {datasetProfile.overview.fileName}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('upload')}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Upload Dataset
            </button>
          </div>
        </header>

        {/* Notification Toast */}
        {toast && (
          <div className="px-4 sm:px-8 pt-4">
            <div
              className={`p-3.5 rounded-lg border flex items-center gap-2.5 text-xs ${
                toast.type === 'success'
                  ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200'
                  : 'bg-rose-950/60 border-rose-800 text-rose-200'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        {/* Active View */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardHome
              userName={userProfile?.name || user?.displayName || 'Analyst'}
              profile={datasetProfile}
              aiResult={aiResult}
              historyCount={historyItems.length}
              recentAnalyses={historyItems}
              onNavigate={setActiveSection}
              onOpenSaved={handleOpenSavedAnalysis}
            />
          )}

          {activeSection === 'upload' && (
            <UploadView
              dataset={dataset}
              rawFile={rawFile}
              maxFileSizeMb={maxFileSizeMb}
              maxRowsToProcess={maxRowsToProcess}
              aiSampleRows={aiSampleRows}
              consentGiven={consentGiven}
              onConsentChange={handleConsentChange}
              onDatasetLoaded={handleDatasetLoaded}
              onRunAiAnalysis={() => void handleRunAiAnalysis()}
              aiLoading={aiLoading}
              onGoToProfiling={() => setActiveSection('profiling')}
            />
          )}

          {activeSection === 'profiling' && (
            <ProfilingView
              profile={datasetProfile}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'recommendations' && (
            <RecommendationsView
              profile={datasetProfile}
              aiResult={aiResult}
              aiLoading={aiLoading}
              aiError={aiError}
              consentGiven={consentGiven}
              overrides={overrides}
              onOverridesChange={setOverrides}
              onRunAiAnalysis={(custom) => void handleRunAiAnalysis(custom)}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'statistical' && (
            <StatisticalView
              profile={datasetProfile}
              aiResult={aiResult}
              aiLoading={aiLoading}
              aiError={aiError}
              onRunAiAnalysis={() => void handleRunAiAnalysis()}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'insights' && (
            <InsightsView
              profile={datasetProfile}
              aiResult={aiResult}
              aiLoading={aiLoading}
              aiError={aiError}
              onRunAiAnalysis={() => void handleRunAiAnalysis()}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsView
              profile={datasetProfile}
              aiResult={aiResult}
              onSaveToCloud={handleSaveToCloud}
              savingCloud={savingCloud}
              savedId={savedAnalysisId}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'history' && (
            <HistoryView
              analyses={historyItems}
              loading={historyLoading}
              onRefresh={() => void loadHistory()}
              onOpenAnalysis={handleOpenSavedAnalysis}
              onDeleteAnalysis={handleDeleteSavedAnalysis}
            />
          )}

          {activeSection === 'profile' && <ProfileView />}

          {activeSection === 'settings' && (
            <SettingsView
              maxFileSizeMb={maxFileSizeMb}
              maxRowsToProcess={maxRowsToProcess}
              aiSampleRows={aiSampleRows}
              consentGiven={consentGiven}
              onUpdateSettings={handleUpdateSettings}
            />
          )}
        </main>
      </div>
    </div>
  );
}
