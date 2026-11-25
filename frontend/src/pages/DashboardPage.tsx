import React, { useEffect, useState } from 'react';
import { 
  Camera, AlertTriangle, CheckCircle, ShieldAlert, Plus, 
  ChevronRight, Activity, RefreshCw, Eye, MapPin, BadgeCheck, CheckCircle2 
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { 
  fetchDashboardStats, fetchAnalysisHistory, DashboardStats, 
  HistoryRecord, AnalysisResultData, convertRecordToResultData, UserProfile 
} from '../services/api';

interface DashboardPageProps {
  onNavigate: (view: string) => void;
  onSelectRecord?: (result: AnalysisResultData, imageUrl: string) => void;
  currentUser: UserProfile;
}

export default function DashboardPage({ onNavigate, onSelectRecord, currentUser }: DashboardPageProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentRecords, setRecentRecords] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastSynced, setLastSynced] = useState<string>('');
  const [syncNotice, setSyncNotice] = useState<boolean>(false);

  const loadDashboardData = async (isManualRefresh = false) => {
    setLoading(true);
    try {
      const [statsRes, historyRes] = await Promise.all([
        fetchDashboardStats(currentUser.id),
        fetchAnalysisHistory(currentUser.id),
      ]);
      // تأخير بصري بسيط (500ms) عند الضغط اليدوي عشان المستخدم يشوف حركة الـ Sync بوضوح
      if (isManualRefresh) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      setStats(statsRes.stats);
      setRecentRecords(historyRes.history.slice(0, 5));
      setLastSynced(new Date().toLocaleTimeString());
      if (isManualRefresh) {
        setSyncNotice(true);
        setTimeout(() => setSyncNotice(false), 3000);
      }
    } catch (err) {
      console.warn("Could not load user dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData(false);
  }, [currentUser.id]);

  const chartData = stats && stats.timeline_trend.length > 0
    ? stats.timeline_trend.map((item) => ({
        name: `#${item.id} (${item.timestamp.split(' ')[0].slice(5)})`,
        MalignantRisk: item.malignant_probability,
        Confidence: item.confidence_percent,
      }))
    : [
        { name: 'Baseline', MalignantRisk: 0, Confidence: 100 },
      ];

  const totalScans = stats ? stats.total_scans : 0;
  const malignantCount = stats ? stats.malignant_detected : 0;
  const benignCount = stats ? stats.benign_detected : 0;
  const syntheticCount = stats ? stats.synthetic_filtered : 0;

  const handleOpenRecord = (rec: HistoryRecord) => {
    if (onSelectRecord) {
      const converted = convertRecordToResultData(rec);
      onSelectRecord(converted, rec.original_image_base64 || rec.gradcam_overlay_base64 || '');
    } else {
      onNavigate('history');
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-cyan-400">
              <Activity className="w-3.5 h-3.5" /> Personal Telemetry Workspace
            </span>
            <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30 flex items-center gap-1">
              <BadgeCheck className="w-3.5 h-3.5" /> {currentUser.user_code}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white">
            Hi, <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-cyan-400">{currentUser.full_name}</span> 👋
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Role: <strong className="text-slate-200">{currentUser.role}</strong> • Account: <strong className="text-cyan-400">{currentUser.email}</strong>
            {lastSynced && <span className="ml-2 text-[11px] text-slate-400 font-mono">• Last Synced: {lastSynced}</span>}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {syncNotice && (
            <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 rounded-xl flex items-center gap-1.5 animate-fade-in">
              <CheckCircle2 className="w-4 h-4" /> Data Synced!
            </span>
          )}

          <button
            onClick={() => loadDashboardData(true)}
            disabled={loading}
            className="medvolve-card px-4 py-2.5 rounded-xl text-xs font-bold text-slate-200 hover:text-cyan-400 flex items-center gap-2 cursor-pointer disabled:opacity-60"
            title="Refresh Database Telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
            <span>{loading ? 'Syncing...' : 'Sync DB'}</span>
          </button>

          <button
            onClick={() => onNavigate('new-analysis')}
            className="glow-btn text-slate-950 font-black px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Lesion Scan
          </button>
        </div>
      </div>

      {/* 4 Medvolve Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-2xl medvolve-card space-y-3">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-semibold">My Total Scans</span>
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Camera className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white">{totalScans}</div>
          <p className="text-[11px] text-cyan-400 font-medium">Account ID: {currentUser.user_code}</p>
        </div>

        <div className="p-5 rounded-2xl medvolve-card space-y-3">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-semibold">High-Risk (Malignant)</span>
            <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-rose-400">{malignantCount}</div>
          <p className="text-[11px] text-slate-400">
            {totalScans > 0 ? `${((malignantCount / totalScans) * 100).toFixed(1)}% of your scans` : 'No scans yet'}
          </p>
        </div>

        <div className="p-5 rounded-2xl medvolve-card space-y-3">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-semibold">Low-Risk (Benign)</span>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-400">{benignCount}</div>
          <p className="text-[11px] text-slate-400">
            {totalScans > 0 ? `${((benignCount / totalScans) * 100).toFixed(1)}% of your scans` : 'No scans yet'}
          </p>
        </div>

        <div className="p-5 rounded-2xl medvolve-card space-y-3">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-xs font-semibold">Synthetic / AI Filtered</span>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-400">{syntheticCount}</div>
          <p className="text-[11px] text-amber-300/80">Authenticity screener active</p>
        </div>
      </div>

      {/* Longitudinal Risk Progression Chart + Recent Database Records */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-3xl medvolve-card space-y-5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <h3 className="text-base font-bold text-white">My Longitudinal Risk Progression</h3>
              <p className="text-[11px] text-slate-400">Tracks Malignancy Probability (%) across your personal scans</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-rose-400">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Malignancy Risk %
              </span>
              <span className="flex items-center gap-1.5 text-cyan-400">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Confidence %
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} domain={[0, 100]} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#070C1A', 
                    borderColor: 'rgba(6, 182, 212, 0.3)', 
                    borderRadius: '12px',
                    fontSize: '12px'
                  }} 
                />
                <Area type="monotone" dataKey="Confidence" stroke="#06B6D4" strokeWidth={2} fill="url(#confGrad)" />
                <Area type="monotone" dataKey="MalignantRisk" stroke="#F43F5E" strokeWidth={2.5} fill="url(#riskGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Database Scans */}
        <div className="lg:col-span-5 p-6 rounded-3xl medvolve-card flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold text-white">My Recent Scans</h3>
                <p className="text-[11px] text-slate-400">Click any scan to open its Grad-CAM report</p>
              </div>
              <button 
                onClick={() => onNavigate('history')} 
                className="text-xs text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                Full Archive <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentRecords.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-center space-y-3">
                <p className="text-xs text-slate-400">No scans recorded in your account yet, {currentUser.full_name}.</p>
                <button
                  onClick={() => onNavigate('new-analysis')}
                  className="text-xs font-bold text-cyan-400 hover:underline cursor-pointer"
                >
                  + Upload your first lesion image
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentRecords.map((item) => {
                  const isMal = item.prediction === 'Malignant';
                  return (
                    <div 
                      key={item.id} 
                      onClick={() => handleOpenRecord(item)}
                      className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/70 hover:bg-slate-900 border border-slate-800/90 hover:border-cyan-500/40 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 overflow-hidden shrink-0">
                          {item.gradcam_overlay_base64 || item.original_image_base64 ? (
                            <img 
                              src={item.gradcam_overlay_base64 || item.original_image_base64 || ''} 
                              alt={item.filename} 
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] font-mono text-slate-500">IMG</div>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors">
                              {item.patient_tag || item.filename}
                            </p>
                            <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                              <MapPin className="w-3 h-3 text-cyan-400" /> {item.body_site}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isMal ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30' : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            }`}>
                              {item.prediction} ({item.malignant_probability}% Risk)
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right flex items-center gap-2">
                        <div className="text-[10px] text-slate-400 font-mono">
                          <p>{item.timestamp.split(' ')[0]}</p>
                          <p>{item.timestamp.split(' ')[1]}</p>
                        </div>
                        <Eye className="w-4 h-4 text-slate-500 group-hover:text-cyan-400" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}