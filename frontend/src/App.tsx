import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import Footer from './components/layout/Footer';
import type { LandingSubMode } from './pages/LandingPage';
import {
  AnalysisResultData,
  SkinCareHistoryRecord,
  SkinCareReportData,
  UserProfile,
  clearAuthToken,
  deleteSkinCareHistoryItem,
  fetchSkinCareHistory,
  hasValidSessionToken,
  setUnauthorizedHandler,
} from './services/api';
import { safeStorageGet, safeStorageRemove, safeStorageSet } from '@/lib/utils';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const PortalSelectorPage = lazy(() => import('./pages/PortalSelectorPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const NewAnalysisPage = lazy(() => import('./pages/NewAnalysisPage'));
const ResultsPage = lazy(() => import('./pages/ResultsPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const ModelCardPage = lazy(() => import('./pages/ModelCardPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const SkinCareDashboardPage = lazy(() => import('./pages/SkinCareDashboardPage'));
const SkinCarePage = lazy(() => import('./pages/SkinCarePage'));
const IngredientsGuidePage = lazy(() => import('./pages/IngredientsGuidePage'));

type ClinicalSuite = 'oncology' | 'skincare';

const PROTECTED_VIEWS = new Set([
  'portal-select',
  'dashboard',
  'new-analysis',
  'results',
  'history',
  'model-card',
  'settings',
  'skincare-dashboard',
  'skincare',
  'skincare-ingredients',
]);

const SKINCARE_VIEWS = new Set([
  'skincare-dashboard',
  'skincare',
  'skincare-ingredients',
]);

const ONCOLOGY_VIEWS = new Set([
  'dashboard',
  'new-analysis',
  'results',
  'history',
]);

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[360px] items-center justify-center p-8"
    >
      <div className="glass-surface flex items-center gap-3 rounded-2xl px-5 py-3.5 text-xs font-semibold text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
        <span>Loading clinical workspace...</span>
      </div>
    </div>
  );
}

function readStoredUser(): UserProfile | null {
  const saved = safeStorageGet('skinai_user');
  if (!saved) return null;

  try {
    if (!hasValidSessionToken()) {
      safeStorageRemove('skinai_user');
      return null;
    }
    return JSON.parse(saved) as UserProfile;
  } catch {
    safeStorageRemove('skinai_user');
    return null;
  }
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(readStoredUser);
  const [currentView, setCurrentView] = useState<string>(() =>
    readStoredUser() ? 'portal-select' : 'landing'
  );
  const [activeSuite, setActiveSuite] = useState<ClinicalSuite>('oncology');
  const [pendingSuite, setPendingSuite] = useState<ClinicalSuite | null>(null);
  const [landingSubMode, setLandingSubMode] = useState<LandingSubMode>('gateway');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = safeStorageGet('skinai_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(theme);
    safeStorageSet('skinai_theme', theme);
  }, [theme]);

  const [latestResult, setLatestResult] = useState<AnalysisResultData | null>(null);
  const [latestImageUrl, setLatestImageUrl] = useState<string | null>(null);

  const [skincareHistory, setSkincareHistory] = useState<SkinCareHistoryRecord[]>([]);
  const [loadingSkinCare, setLoadingSkinCare] = useState<boolean>(false);
  const [skincareError, setSkincareError] = useState<string | null>(null);
  const [selectedSkinCareReport, setSelectedSkinCareReport] =
    useState<SkinCareReportData | null>(null);
  const [skincareSessionKey, setSkincareSessionKey] = useState<number>(0);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const replaceLatestImageUrl = useCallback((nextUrl: string | null) => {
    setLatestImageUrl((prev) => {
      if (prev && prev !== nextUrl && prev.startsWith('blob:')) {
        URL.revokeObjectURL(prev);
      }
      return nextUrl;
    });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      setCurrentUser(null);
      setPendingSuite(null);
      setMobileSidebarOpen(false);
      setLatestResult(null);
      replaceLatestImageUrl(null);
      setSkincareHistory([]);
      setSelectedSkinCareReport(null);
      setSkincareError(null);
      setAuthNotice(msg || 'Your session expired. Please sign in again.');
      setCurrentView('auth');
    });
    return () => setUnauthorizedHandler(null);
  }, [replaceLatestImageUrl]);

  const loadSkinCareHistory = useCallback(async () => {
    setLoadingSkinCare(true);
    setSkincareError(null);
    try {
      const data = await fetchSkinCareHistory();
      setSkincareHistory(data.history || []);
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to load skincare archive from server.';
      setSkincareError(msg);
    } finally {
      setLoadingSkinCare(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser?.id && currentView === 'skincare-dashboard') {
      loadSkinCareHistory();
    }
  }, [currentUser?.id, currentView, loadSkinCareHistory]);

  const handleAuthSuccess = (user: UserProfile) => {
    setAuthNotice(null);
    setLatestResult(null);
    replaceLatestImageUrl(null);
    setSkincareHistory([]);
    setSelectedSkinCareReport(null);
    setSkincareError(null);
    setCurrentUser(user);
    safeStorageSet('skinai_user', JSON.stringify(user));
    if (pendingSuite) {
      const targetSuite = pendingSuite;
      setPendingSuite(null);
      setActiveSuite(targetSuite);
      setCurrentView(targetSuite === 'skincare' ? 'skincare-dashboard' : 'dashboard');
    } else {
      setCurrentView('portal-select');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setAuthNotice(null);
    setCurrentUser(null);
    safeStorageRemove('skinai_user');
    clearAuthToken();
    setPendingSuite(null);
    setMobileSidebarOpen(false);
    setLatestResult(null);
    replaceLatestImageUrl(null);
    setSkincareHistory([]);
    setSelectedSkinCareReport(null);
    setSkincareError(null);
    setLandingSubMode('gateway');
    setCurrentView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: string, sectionId?: string) => {
    setMobileSidebarOpen(false);
    setAuthNotice(null);
    setPendingSuite(null);

    if (PROTECTED_VIEWS.has(view) && !currentUser) {
      setCurrentView('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (SKINCARE_VIEWS.has(view)) {
      setActiveSuite('skincare');
    } else if (ONCOLOGY_VIEWS.has(view)) {
      setActiveSuite('oncology');
    }

    if (view === 'skincare') {
      setSelectedSkinCareReport(null);
      setSkincareSessionKey((prev) => prev + 1);
    }

    if (view === 'landing' && !sectionId) {
      setLandingSubMode('gateway');
    }

    setCurrentView(view);

    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSwitchSuite = (targetSuite: ClinicalSuite) => {
    setMobileSidebarOpen(false);
    setAuthNotice(null);
    setPendingSuite(null);
    setActiveSuite(targetSuite);

    if (!currentUser) {
      setLandingSubMode(targetSuite === 'skincare' ? 'skincare' : 'oncology');
      setCurrentView('landing');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setCurrentView(targetSuite === 'skincare' ? 'skincare-dashboard' : 'dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnterWorkspace = (suite: ClinicalSuite) => {
    setAuthNotice(null);
    setActiveSuite(suite);
    if (!currentUser) {
      setPendingSuite(suite);
      setCurrentView('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setCurrentView(suite === 'skincare' ? 'skincare-dashboard' : 'dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalyzeComplete = (result: AnalysisResultData, originalImageUrl: string) => {
    setLatestResult(result);
    replaceLatestImageUrl(originalImageUrl);
    setActiveSuite('oncology');
    setCurrentView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewRecordDetails = (result?: AnalysisResultData, imageUrl?: string) => {
    if (result && imageUrl) {
      setLatestResult(result);
      replaceLatestImageUrl(imageUrl);
      setActiveSuite('oncology');
      setCurrentView('results');
    } else {
      setActiveSuite('oncology');
      setCurrentView('new-analysis');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSkinCareRecord = (record: SkinCareHistoryRecord) => {
    setSelectedSkinCareReport({
      success: true,
      record_id: record.id,
      timestamp: record.timestamp,
      filename: record.filename,
      skincare_report: record.skincare_report,
    });
    setActiveSuite('skincare');
    setCurrentView('skincare');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSkinCareRecord = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUser) return;
    setSkincareError(null);
    try {
      await deleteSkinCareHistoryItem(id);
      setSkincareHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to delete skincare record.';
      setSkincareError(msg);
    }
  };

  const isAuthenticatedWorkspace = Boolean(
    currentUser && !['landing', 'auth', 'portal-select'].includes(currentView)
  );

  const renderContent = () => {
    if (currentView === 'landing') {
      return (
        <LandingPage
          subMode={landingSubMode}
          onSelectSubMode={setLandingSubMode}
          onEnterWorkspace={handleEnterWorkspace}
        />
      );
    }

    if (currentView === 'auth' || !currentUser) {
      return (
        <AuthPage
          onAuthSuccess={handleAuthSuccess}
          sessionMessage={authNotice}
          onDismissSessionMessage={() => setAuthNotice(null)}
          onBackToLanding={() => {
            setAuthNotice(null);
            setPendingSuite(null);
            setLandingSubMode('gateway');
            setCurrentView('landing');
          }}
        />
      );
    }

    if (currentView === 'portal-select') {
      return (
        <PortalSelectorPage
          currentUser={currentUser}
          onSelectWorkspace={(suite) => {
            setActiveSuite(suite);
            setCurrentView(suite === 'skincare' ? 'skincare-dashboard' : 'dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectLandingSubMode={(mode) => {
            setLandingSubMode(mode);
            setCurrentView('landing');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      );
    }

    if (currentView === 'skincare-dashboard') {
      return (
        <SkinCareDashboardPage
          currentUser={currentUser}
          skincareHistory={skincareHistory}
          loading={loadingSkinCare}
          error={skincareError}
          onRefresh={() => loadSkinCareHistory()}
          onNewScan={() => {
            setSelectedSkinCareReport(null);
            setSkincareSessionKey((prev) => prev + 1);
            setActiveSuite('skincare');
            setCurrentView('skincare');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenRecord={handleOpenSkinCareRecord}
          onDeleteRecord={handleDeleteSkinCareRecord}
        />
      );
    }

    if (currentView === 'skincare') {
      return (
        <SkinCarePage
          key={skincareSessionKey}
          currentUser={currentUser}
          initialReport={selectedSkinCareReport}
        />
      );
    }

    if (currentView === 'skincare-ingredients') {
      return (
        <IngredientsGuidePage
          onStartScan={() => {
            setSelectedSkinCareReport(null);
            setSkincareSessionKey((prev) => prev + 1);
            setActiveSuite('skincare');
            setCurrentView('skincare');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      );
    }

    if (currentView === 'dashboard') {
      return (
        <DashboardPage
          onNavigate={handleNavigate}
          onSelectRecord={handleViewRecordDetails}
          currentUser={currentUser}
        />
      );
    }

    if (currentView === 'new-analysis') {
      return (
        <NewAnalysisPage
          onAnalyzeComplete={handleAnalyzeComplete}
          currentUser={currentUser}
        />
      );
    }

    if (currentView === 'results') {
      return (
        <ResultsPage
          onBack={() => handleNavigate('new-analysis')}
          resultData={latestResult}
          originalImageUrl={latestImageUrl}
        />
      );
    }

    if (currentView === 'history') {
      return (
        <HistoryPage
          onViewDetails={handleViewRecordDetails}
          currentUser={currentUser}
        />
      );
    }

    if (currentView === 'model-card') {
      return <ModelCardPage />;
    }

    if (currentView === 'settings') {
      return (
        <SettingsPage
          currentUser={currentUser}
          onUserUpdated={(updatedUser) => {
            setCurrentUser(updatedUser);
            safeStorageSet('skinai_user', JSON.stringify(updatedUser));
          }}
        />
      );
    }

    return (
      <DashboardPage
        onNavigate={handleNavigate}
        onSelectRecord={handleViewRecordDetails}
        currentUser={currentUser}
      />
    );
  };

  return (
    <ErrorBoundary
      onReset={() => {
        setMobileSidebarOpen(false);
        setCurrentView(currentUser ? 'portal-select' : 'landing');
      }}
    >
      <div className="relative flex min-h-screen flex-col text-foreground selection:bg-violet-500/25 selection:text-foreground">
        {/* Ambient Velvet Purple / Lavender Glow Orbs for Liquid Glass Refraction */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div
            className="absolute -top-36 -start-24 h-[480px] w-[480px] rounded-full opacity-55 dark:opacity-45"
            style={{
              background:
                'radial-gradient(circle, rgba(139, 92, 246, 0.34) 0%, rgba(109, 40, 217, 0.12) 48%, transparent 72%)',
            }}
          />
          <div
            className="absolute -bottom-40 -end-24 h-[520px] w-[520px] rounded-full opacity-50 dark:opacity-40"
            style={{
              background:
                'radial-gradient(circle, rgba(192, 132, 252, 0.28) 0%, rgba(126, 34, 206, 0.13) 48%, transparent 72%)',
            }}
          />
        </div>

        <Navbar
          onNavigate={handleNavigate}
          currentView={currentView}
          currentUser={currentUser}
          onLogout={handleLogout}
          theme={theme}
          onToggleTheme={toggleTheme}
          activeSuite={activeSuite}
          onSwitchSuite={handleSwitchSuite}
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          showMobileMenuButton={isAuthenticatedWorkspace}
        />

        <div className="flex flex-1 min-w-0">
          {isAuthenticatedWorkspace && (
            <Sidebar
              currentView={currentView}
              activeSuite={activeSuite}
              onNavigate={handleNavigate}
              onSwitchSuite={handleSwitchSuite}
              mobileOpen={mobileSidebarOpen}
              onMobileOpenChange={setMobileSidebarOpen}
            />
          )}

          <main className="flex-1 min-w-0">
            <Suspense fallback={<RouteFallback />}>{renderContent()}</Suspense>
          </main>
        </div>

        <Footer />
      </div>
    </ErrorBoundary>
  );
}
