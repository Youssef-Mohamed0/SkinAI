import React, { useState, useEffect } from 'react';
import { 
  Microscope, Sparkles, ChevronRight, Droplets, Sun, Pill, 
  Flame, CheckCircle2, Scan, Eye, Trash2, RefreshCw 
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import Footer from './components/layout/Footer';
import LandingPage, { LandingSubMode } from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import NewAnalysisPage from './pages/NewAnalysisPage';
import SkinCarePage from './pages/SkinCarePage';
import ResultsPage from './pages/ResultsPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';
import ModelCardPage from './pages/ModelCardPage';
import { 
  AnalysisResultData, UserProfile, SkinCareHistoryRecord, 
  SkinCareReportData, fetchSkinCareHistory, deleteSkinCareHistoryItem, clearAuthToken, hasValidSessionToken 
} from './services/api';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('skinai_user');
      if (!saved || !hasValidSessionToken()) {
        localStorage.removeItem('skinai_user');
        clearAuthToken();
        return null;
      }
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem('skinai_user');
      clearAuthToken();
      return null;
    }
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const savedTheme = localStorage.getItem('skinai_theme');
    return (savedTheme === 'light' || savedTheme === 'dark') ? savedTheme : 'dark';
  });

  const [activeSuite, setActiveSuite] = useState<'oncology' | 'skincare'>('oncology');
  const [landingSubMode, setLandingSubMode] = useState<LandingSubMode>('gateway');
  const [currentView, setCurrentView] = useState<string>('landing');

  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const [transitionSuite, setTransitionSuite] = useState<'oncology' | 'skincare'>('oncology');
  const [transitionTitle, setTransitionTitle] = useState<string>('');
  const [transitionStep, setTransitionStep] = useState<string>('');
  const [transitionProgress, setTransitionProgress] = useState<number>(0);

  const [analysisResult, setAnalysisResult] = useState<AnalysisResultData | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);

  // سجل فحوصات الـ Skin Care المحفوظة في الداتابيز للمستخدم الحالي
  const [skincareHistory, setSkincareHistory] = useState<SkinCareHistoryRecord[]>([]);
  const [selectedSkincareReport, setSelectedSkincareReport] = useState<SkinCareReportData | null>(null);
  const [loadingSkincareDB, setLoadingSkincareDB] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.remove('light');
    }
    localStorage.setItem('skinai_theme', theme);
  }, [theme]);

  const loadUserSkinCareHistory = async () => {
    if (!currentUser) return;
    setLoadingSkincareDB(true);
    try {
      const res = await fetchSkinCareHistory(currentUser.id);
      setSkincareHistory(res.history);
    } catch (e) {
      console.warn("Could not load skincare history:", e);
    } finally {
      setLoadingSkincareDB(false);
    }
  };

  useEffect(() => {
    if (currentUser && (currentView === 'skincare-dashboard' || activeSuite === 'skincare')) {
      loadUserSkinCareHistory();
    }
  }, [currentUser, currentView, activeSuite]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const runCinematicPortalAnimation = (
    suite: 'oncology' | 'skincare',
    onSwitchScreen: () => void
  ) => {
    setTransitionSuite(suite);
    setTransitionTitle(
      suite === 'skincare'
        ? 'INITIALIZING DERMCARE & ACNE AI PORTAL'
        : 'INITIALIZING ONCOLOGY & GRAD-CAM PORTAL'
    );
    setTransitionStep(
      suite === 'skincare'
        ? 'Calibrating CIELAB Erythema & Sebum Optical Sensors...'
        : 'Loading MobileNetV2 Weights & Convolutional Grad-CAM Layers...'
    );
    setTransitionProgress(12);
    setIsTransitioning(true);

    setTimeout(() => {
      setTransitionProgress(48);
      setTransitionStep(
        suite === 'skincare'
          ? 'Mounting DermNet + Pharmacy Medication Matrix...'
          : 'Activating OpenCV Quality Gate & ROI Reticle...'
      );
    }, 450);

    setTimeout(() => {
      setTransitionProgress(86);
      onSwitchScreen();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 950);

    setTimeout(() => {
      setTransitionProgress(100);
      setTransitionStep('Neural Environment Ready • Rendering Interface...');
    }, 1300);

    setTimeout(() => {
      setIsTransitioning(false);
    }, 1650);
  };

  const handleSelectLandingSubMode = (mode: LandingSubMode) => {
    if (mode === 'gateway') {
      setLandingSubMode('gateway');
      setCurrentView('landing');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    runCinematicPortalAnimation(mode, () => {
      setActiveSuite(mode);
      setLandingSubMode(mode);
      setCurrentView('landing');
    });
  };

  const triggerWorkspaceSuite = (targetSuite: 'oncology' | 'skincare', targetView?: string) => {
    runCinematicPortalAnimation(targetSuite, () => {
      setActiveSuite(targetSuite);
      if (!currentUser) {
        setCurrentView('auth');
      } else {
        setCurrentView(targetView || (targetSuite === 'skincare' ? 'skincare-dashboard' : 'dashboard'));
      }
    });
  };

  const handleNavigate = (view: string, sectionId?: string) => {
    if (view === 'landing') {
      setCurrentView('landing');
      if (!sectionId) {
        setLandingSubMode('gateway');
      }
      if (sectionId) {
        setTimeout(() => {
          const elem = document.getElementById(sectionId);
          if (elem) elem.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
      return;
    }

    const protectedViews = [
      'portal-select', 'dashboard', 'new-analysis', 'skincare-dashboard',
      'skincare', 'skincare-ingredients', 'results', 'history', 'model-card', 'settings'
    ];
    if (protectedViews.includes(view) && !currentUser) {
      setCurrentView('auth');
      return;
    }

    if (view === 'skincare') {
      setSelectedSkincareReport(null);
    }
    setCurrentView(view);
  };

  const handleAuthSuccess = (user: UserProfile) => {
    localStorage.setItem('skinai_user', JSON.stringify(user));
    setCurrentUser(user);
    setCurrentView(activeSuite === 'skincare' ? 'skincare-dashboard' : 'dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('skinai_user');
    clearAuthToken();
    setCurrentUser(null);
    setAnalysisResult(null);
    setLandingSubMode('gateway');
    setCurrentView('landing');
  };

  const handleAnalysisComplete = (result: AnalysisResultData, imageUrl: string) => {
    setAnalysisResult(result);
    setOriginalImageUrl(imageUrl);
    setCurrentView('results');
  };

  const handleOpenSavedSkincareRecord = (rec: SkinCareHistoryRecord) => {
    if (!rec.skincare_report) return;
    setSelectedSkincareReport({
      success: true,
      record_id: rec.id,
      timestamp: rec.timestamp,
      filename: rec.filename,
      skincare_report: rec.skincare_report
    });
    setCurrentView('skincare');
  };

  const handleDeleteSkincareRecord = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteSkinCareHistoryItem(id);
      setSkincareHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      alert('Failed to delete skincare record');
    }
  };

  const renderPortalSelector = () => (
    <div className="max-w-6xl mx-auto px-6 py-14 space-y-10 animate-portal-view">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="text-xs font-mono uppercase tracking-widest text-cyan-400">
          Active Session: {currentUser?.full_name} ({currentUser?.user_code})
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-white">
          Switch Your AI Diagnostic Suite
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Select which specialized environment or landing showcase you want to open.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div
          onClick={() => triggerWorkspaceSuite('oncology', 'dashboard')}
          className="medvolve-card rounded-3xl p-8 cursor-pointer hover:scale-[1.02] transition-all duration-300 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-400">
              <Microscope className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-white">Skin Cancer & Lesion Suite</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Open your Oncology Dashboard, upload lesion scans, inspect Grad-CAM heatmaps, and export clinical PDF reports.
            </p>
          </div>
          <div className="pt-4 border-t border-slate-800 flex justify-between items-center">
            <button
              onClick={(e) => { e.stopPropagation(); handleSelectLandingSubMode('oncology'); }}
              className="text-xs text-cyan-400 hover:underline cursor-pointer"
            >
              View Cancer Landing Page
            </button>
            <span className="glow-btn text-slate-950 font-black px-5 py-2.5 rounded-full text-xs flex items-center gap-1.5">
              Open Oncology Console <ChevronRight className="w-4 h-4" />
            </span>
          </div>
        </div>

        <div
          onClick={() => triggerWorkspaceSuite('skincare', 'skincare-dashboard')}
          className="medvolve-card rounded-3xl p-8 cursor-pointer hover:scale-[1.02] transition-all duration-300 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-teal-500/15 border border-teal-400/30 flex items-center justify-center text-teal-400">
              <Sparkles className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-white">AI Skin Care & Acne Suite</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Open your Skin Care Dashboard, track saved acne scans in SQLite, get pharmacy trade-name ointments, and export PDF routines.
            </p>
          </div>
          <div className="pt-4 border-t border-slate-800 flex justify-between items-center">
            <button
              onClick={(e) => { e.stopPropagation(); handleSelectLandingSubMode('skincare'); }}
              className="text-xs text-teal-400 hover:underline cursor-pointer"
            >
              View Skin Care Landing Page
            </button>
            <span className="bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 font-black px-5 py-2.5 rounded-full text-xs flex items-center gap-1.5 shadow-lg">
              Open Skin Care Console <ChevronRight className="w-4 h-4" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  // الداشبورد المستقلة الخاصة بعالم الـ Skin Care (مربوطة بالداتابيز وبتعرض منحنى تحسن الحبوب والروتين المحفوظ!)
  const renderSkinCareDashboard = () => {
    const totalCareScans = skincareHistory.length;
    const avgRedness = totalCareScans > 0
      ? (skincareHistory.reduce((acc, r) => acc + r.redness_index, 0) / totalCareScans).toFixed(1)
      : '0.0';
    const avgPigment = totalCareScans > 0
      ? (skincareHistory.reduce((acc, r) => acc + r.pigmentation_index, 0) / totalCareScans).toFixed(1)
      : '0.0';
    const latestSkinType = totalCareScans > 0 ? skincareHistory[0].skin_type : 'Not Set Yet';

    const careChartData = totalCareScans > 0
      ? [...skincareHistory].reverse().slice(-12).map((item) => ({
          name: `#${item.id} (${item.timestamp.split(' ')[0].slice(5)})`,
          Redness: item.redness_index,
          DarkSpots: item.pigmentation_index,
        }))
      : [{ name: 'Baseline', Redness: 0, DarkSpots: 0 }];

    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-portal-view">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-teal-400 flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Personalized Dermatology & Regimen Workspace • {currentUser?.user_code}
            </span>
            <h1 className="text-2xl md:text-3xl font-black text-white">
              Skin Care & Acne Dashboard — Hi, <span className="text-teal-400">{currentUser?.full_name}</span> ✨
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Track your saved acne scans, erythema redness reduction, and pharmacy routines over time.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadUserSkinCareHistory}
              className="medvolve-card px-4 py-2.5 rounded-xl text-xs font-bold text-slate-200 hover:text-teal-400 flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingSkincareDB ? 'animate-spin text-teal-400' : ''}`} />
              <span>Sync Routine DB</span>
            </button>
            <button
              onClick={() => { setSelectedSkincareReport(null); setCurrentView('skincare'); }}
              className="glow-btn text-slate-950 font-black px-6 py-3 rounded-xl text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> New Acne / Blemish Scan
            </button>
          </div>
        </div>

        {/* 4 Live Database Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="p-5 rounded-2xl medvolve-card space-y-2">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-semibold">My Saved Skin Care Scans</span>
              <Sparkles className="w-4 h-4 text-teal-400" />
            </div>
            <div className="text-3xl font-black text-white">{totalCareScans}</div>
            <p className="text-[11px] text-teal-400">Stored in SQLite Archive</p>
          </div>

          <div className="p-5 rounded-2xl medvolve-card space-y-2">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-semibold">Avg. Erythema (Redness)</span>
              <Flame className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-3xl font-black text-rose-400">{avgRedness}%</div>
            <p className="text-[11px] text-slate-400">Inflammatory redness index</p>
          </div>

          <div className="p-5 rounded-2xl medvolve-card space-y-2">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-semibold">Avg. PIH (Dark Spots)</span>
              <Sun className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-3xl font-black text-amber-400">{avgPigment}%</div>
            <p className="text-[11px] text-slate-400">Post-acne hyperpigmentation</p>
          </div>

          <div className="p-5 rounded-2xl medvolve-card space-y-2">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-semibold">Last Analyzed Skin Type</span>
              <Droplets className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-black text-cyan-400">{latestSkinType}</div>
            <p className="text-[11px] text-slate-400">Matched with Pharmacy Meds</p>
          </div>
        </div>

        {/* Chart + Saved Skin Care Scans List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 p-6 rounded-3xl medvolve-card space-y-5">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h3 className="text-base font-bold text-white">Acne Redness & Dark Spots Progression</h3>
                <p className="text-[11px] text-slate-400">Tracks Erythema (%) & PIH Pigmentation (%) across your saved routines</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-rose-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Redness %
                </span>
                <span className="flex items-center gap-1.5 text-teal-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-400" /> Dark Spots %
                </span>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={careChartData}>
                  <defs>
                    <linearGradient id="redGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="pihGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#14B8A6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="#64748B" fontSize={11} />
                  <YAxis stroke="#64748B" fontSize={11} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#070C1A',
                      borderColor: 'rgba(20, 184, 166, 0.3)',
                      borderRadius: '12px',
                      fontSize: '12px'
                    }}
                  />
                  <Area type="monotone" dataKey="DarkSpots" stroke="#14B8A6" strokeWidth={2} fill="url(#pihGrad)" />
                  <Area type="monotone" dataKey="Redness" stroke="#F43F5E" strokeWidth={2.5} fill="url(#redGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Saved Skin Care History List */}
          <div className="lg:col-span-5 p-6 rounded-3xl medvolve-card flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-base font-bold text-white">My Saved Acne & Routine History</h3>
                  <p className="text-[11px] text-slate-400">Click any scan to reopen its prescription & PDF</p>
                </div>
              </div>

              {skincareHistory.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-center space-y-3">
                  <p className="text-xs text-slate-400">No skin care scans saved in your account yet, {currentUser?.full_name}.</p>
                  <button
                    onClick={() => { setSelectedSkincareReport(null); setCurrentView('skincare'); }}
                    className="text-xs font-bold text-teal-400 hover:underline cursor-pointer"
                  >
                    + Scan your first blemish & build a routine
                  </button>
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {skincareHistory.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleOpenSavedSkincareRecord(item)}
                      className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/70 hover:bg-slate-900 border border-slate-800/90 hover:border-teal-500/40 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 overflow-hidden shrink-0">
                          <img
                            src={item.annotated_map_base64 || item.original_image_base64}
                            alt={item.filename}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white group-hover:text-teal-300 transition-colors">
                            {item.detected_condition}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30">
                              {item.skin_type} Skin
                            </span>
                            <span className="text-[10px] text-rose-400 font-mono">
                              Redness: {item.redness_index}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="text-[10px] text-slate-400 font-mono text-right">
                          <p>{item.timestamp.split(' ')[0]}</p>
                        </div>
                        <Eye className="w-4 h-4 text-slate-400 group-hover:text-teal-400" />
                        <button
                          onClick={(e) => handleDeleteSkincareRecord(item.id, e)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-500 hover:text-rose-400"
                          title="Delete Scan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderIngredientsGuide = () => (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6 animate-portal-view" dir="rtl">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-white">دليل المواد الفعالة والأدوية الصيدلانية (Active Ingredients & Trade Names)</h1>
          <p className="text-xs text-slate-400 mt-1">مرجع سريع للمواد الفعالة وأشهر أسمائها التجارية في الصيدليات وكيفية استخدامها بأمان.</p>
        </div>
        <button
          onClick={() => { setSelectedSkincareReport(null); setCurrentView('skincare'); }}
          className="glow-btn text-slate-950 font-black px-5 py-2.5 rounded-xl text-xs cursor-pointer"
        >
          فحص صورة جديدة
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[
          {
            name: 'Adapalene 0.1% (Differin / Marpalene)',
            target: 'الحبوب تحت الجلد، الرؤوس السوداء، وتجديد الخلايا (مشتق فيتامين A)',
            how: 'ريتينويد طبي ينظم تقرن الخلايا ويمنع انسداد المسام. يستخدم ليلاً فقط في الظلام بكمية بحجم حبة البازلاء.'
          },
          {
            name: 'Azelaic Acid 15-20% (Skinoren / Azaderm)',
            target: 'البشرة الحساسة/الجافة، الحبوب الملتهبة، والآثار البنية والحمراء',
            how: 'مضاد التهاب ومفتح آمن جداً للبشرة الحساسة، يعالج الحبوب ويفتح البقع البنية في نفس الوقت.'
          },
          {
            name: 'Benzoyl Peroxide + Adapalene (Epiduo / Acnex)',
            target: 'الحبوب الحمراء الملتهبة والرؤوس البيضاء الصديدية',
            how: 'يضخ الأكسجين داخل المسام ليقتل بكتيريا حب الشباب ويجفف الحباية سريعاً. يوضع كنقطة على الحباية فقط ليلاً.'
          },
          {
            name: 'Salicylic Acid BHA 2% (Effaclar / CeraVe SA)',
            target: 'الرؤوس السوداء، المسام الواسعة، والبشرة الدهنية',
            how: 'حمض محب للدهون يخترق المسام المسدودة ويذيب الدهون المتراكمة. يستخدم 2-3 مرات أسبوعياً.'
          },
          {
            name: 'Clindamycin 1% (Clindasol / Dalacin-T)',
            target: 'مضاد حيوي موضعي للحبوب الصديدية الملتهبة',
            how: 'يوضع كنقطة موضعية على رأس الحباية صباحاً ومساءً لمدة 5 إلى 7 أيام لتهدئة العدوى البكتيرية.'
          },
          {
            name: 'Panthenol 5% + Madecassoside (Cicaplast B5 / Shan)',
            target: 'ترميم حاجز البشرة، الإكزيما، وتهدئة الاحمرار بعد المقشرات',
            how: 'يرمم الحاجز الجلدي ويمنع الجفاف والالتهاب أثناء استخدام مراهم الحبوب.'
          }
        ].map((item, idx) => (
          <div key={idx} className="medvolve-card p-6 rounded-3xl space-y-2">
            <h3 className="text-base font-black text-cyan-400" dir="ltr">{item.name}</h3>
            <p className="text-xs font-bold text-teal-300">الاستخدام الأساسي: {item.target}</p>
            <p className="text-xs text-slate-300 leading-relaxed">{item.how}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const renderContent = () => {
    if (!currentUser) {
      return <AuthPage onAuthSuccess={handleAuthSuccess} />;
    }

    if (currentView === 'portal-select') {
      return renderPortalSelector();
    }

    switch (currentView) {
      case 'dashboard':
        return (
          <div className="animate-portal-view">
            <DashboardPage 
              currentUser={currentUser}
              onNavigate={handleNavigate} 
              onSelectRecord={(res, img) => handleAnalysisComplete(res, img)} 
            />
          </div>
        );
      case 'new-analysis':
        return (
          <div className="animate-portal-view">
            <NewAnalysisPage 
              currentUser={currentUser}
              onAnalyzeComplete={handleAnalysisComplete} 
            />
          </div>
        );
      case 'skincare-dashboard':
        return renderSkinCareDashboard();
      case 'skincare':
        return (
          <div className="animate-portal-view">
            <SkinCarePage 
              currentUser={currentUser} 
              initialReport={selectedSkincareReport} 
            />
          </div>
        );
      case 'skincare-ingredients':
        return renderIngredientsGuide();
      case 'results':
        return (
          <div className="animate-portal-view">
            <ResultsPage 
              onBack={() => handleNavigate('new-analysis')} 
              resultData={analysisResult} 
              originalImageUrl={originalImageUrl} 
            />
          </div>
        );
      case 'history':
        return (
          <div className="animate-portal-view">
            <HistoryPage 
              currentUser={currentUser}
              onViewDetails={(res, img) => {
                if (res) handleAnalysisComplete(res, img || '');
                else handleNavigate('results');
              }} 
            />
          </div>
        );
      case 'model-card':
        return (
          <div className="animate-portal-view">
            <ModelCardPage />
          </div>
        );
      case 'settings':
        return (
          <div className="animate-portal-view">
            <SettingsPage 
              currentUser={currentUser} 
              onUserUpdated={(updatedUser) => {
                localStorage.setItem('skinai_user', JSON.stringify(updatedUser));
                setCurrentUser(updatedUser);
              }} 
            />
          </div>
        );
      default:
        return renderPortalSelector();
    }
  };

  return (
    <div className="min-h-screen medvolve-bg text-slate-100 flex flex-col justify-between transition-colors duration-300 relative">
      {isTransitioning && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#030611]/95 backdrop-blur-2xl cyber-grid-moving overflow-hidden">
          <div className="cyber-laser-bar" />

          <div className="relative w-52 h-52 flex items-center justify-center mb-8">
            <div className={`absolute inset-0 rounded-full border-2 border-dashed ${
              transitionSuite === 'skincare' ? 'border-teal-400/60' : 'border-cyan-400/60'
            } cyber-ring-cw`} />
            <div className={`absolute inset-4 rounded-full border-2 border-dotted ${
              transitionSuite === 'skincare' ? 'border-emerald-400/50' : 'border-blue-400/50'
            } cyber-ring-ccw`} />
            <div className="w-28 h-28 rounded-3xl medvolve-card flex flex-col items-center justify-center border border-cyan-400/50 shadow-2xl">
              {transitionSuite === 'skincare' ? (
                <Sparkles className="w-10 h-10 text-teal-400 animate-pulse" />
              ) : (
                <Microscope className="w-10 h-10 text-cyan-400 animate-pulse" />
              )}
              <span className="text-xs font-mono font-black text-white mt-1.5">{transitionProgress}%</span>
            </div>
          </div>

          <div className="max-w-md w-full px-6 text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-[10px] font-mono uppercase tracking-widest text-cyan-300">
              <Scan className="w-3.5 h-3.5 animate-spin" /> Neural Portal Warp Active
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-wider text-white uppercase">
              {transitionTitle}
            </h2>
            <p className="text-xs font-mono text-cyan-300/90 h-5">
              {transitionStep}
            </p>

            <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden p-0.5 border border-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  transitionSuite === 'skincare'
                    ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-cyan-400'
                    : 'bg-gradient-to-r from-cyan-400 via-blue-500 to-teal-400'
                }`}
                style={{ width: `${transitionProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      <Navbar 
        onNavigate={handleNavigate} 
        currentView={currentView} 
        currentUser={currentUser}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={toggleTheme}
        activeSuite={activeSuite}
        onSwitchSuite={(suite) => triggerWorkspaceSuite(suite)}
      />

      <div className="flex-grow flex">
        {currentView !== 'landing' && currentView !== 'auth' && currentView !== 'portal-select' && currentUser && (
          <Sidebar 
            currentView={currentView} 
            activeSuite={activeSuite}
            onNavigate={handleNavigate} 
            onSwitchSuite={(suite) => triggerWorkspaceSuite(suite)}
          />
        )}

        <main className="flex-grow">
          {currentView === 'landing' ? (
            <LandingPage 
              subMode={landingSubMode}
              onSelectSubMode={handleSelectLandingSubMode}
              onEnterWorkspace={(suite) => triggerWorkspaceSuite(suite)}
            />
          ) : currentView === 'auth' ? (
            <AuthPage onAuthSuccess={handleAuthSuccess} />
          ) : (
            renderContent()
          )}
        </main>
      </div>

      <Footer />
    </div>
  );
}