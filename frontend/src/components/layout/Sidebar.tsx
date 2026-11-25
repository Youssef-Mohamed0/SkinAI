import React from 'react';
import { 
  LayoutDashboard, PlusCircle, History, FileBarChart, User, 
  ShieldCheck, Sparkles, Microscope, FlaskConical, ArrowLeftRight 
} from 'lucide-react';

interface SidebarProps {
  currentView: string;
  activeSuite: 'oncology' | 'skincare';
  onNavigate: (view: string) => void;
  onSwitchSuite: (suite: 'oncology' | 'skincare') => void;
}

export default function Sidebar({ currentView, activeSuite, onNavigate, onSwitchSuite }: SidebarProps) {
  const oncologyItems = [
    { id: 'dashboard', label: 'Oncology Dashboard', icon: LayoutDashboard },
    { id: 'new-analysis', label: 'New Lesion Scan', icon: PlusCircle },
    { id: 'results', label: 'Grad-CAM HUD', icon: FileBarChart },
    { id: 'history', label: 'Lesion Archive (DB)', icon: History },
    { id: 'model-card', label: 'AI Model Card', icon: ShieldCheck },
    { id: 'settings', label: 'Account Settings', icon: User },
  ];

  const skincareItems = [
    { id: 'skincare-dashboard', label: 'Skin Care Dashboard', icon: LayoutDashboard },
    { id: 'skincare', label: 'Acne & Blemish Scanner', icon: Sparkles },
    { id: 'skincare-ingredients', label: 'Active Ingredients Guide', icon: FlaskConical },
    { id: 'model-card', label: 'AI Model Card', icon: ShieldCheck },
    { id: 'settings', label: 'Account Settings', icon: User },
  ];

  const menuItems = activeSuite === 'skincare' ? skincareItems : oncologyItems;

  return (
    <aside className="w-64 bg-[#050915]/90 border-r border-cyan-500/15 min-h-[calc(100vh-73px)] p-5 flex flex-col justify-between shrink-0 backdrop-blur-xl">
      <div className="space-y-6">
        <div className="px-3 flex items-center justify-between">
          <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-[0.18em]">
            {activeSuite === 'skincare' ? 'Skin Care Suite' : 'Oncology Suite'}
          </span>
          <span className={`w-2 h-2 rounded-full ${activeSuite === 'skincare' ? 'bg-teal-400' : 'bg-cyan-400'} animate-pulse`} />
        </div>

        <nav className="space-y-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-teal-500/20 to-cyan-500/10 text-cyan-300 border border-cyan-400/30 shadow-lg shadow-cyan-500/5'
                    : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 rounded-2xl medvolve-card space-y-3">
        <div className="flex items-center justify-between">
          <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            {activeSuite === 'skincare' ? <Sparkles className="w-4 h-4 text-teal-400" /> : <Microscope className="w-4 h-4 text-cyan-400" />}
          </div>
          <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
            ACTIVE
          </span>
        </div>

        <div>
          <p className="text-xs font-bold text-white">
            {activeSuite === 'skincare' ? 'DermCare v4 (6-Class)' : 'Oncology Lesion AI'}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            {activeSuite === 'skincare' ? 'Calibrated + Abstain Gate' : 'HAM10000/PAD + Grad-CAM'}
          </p>
        </div>

        <button
          onClick={() => onSwitchSuite(activeSuite === 'skincare' ? 'oncology' : 'skincare')}
          className="w-full pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-bold text-cyan-300 hover:text-teal-300 cursor-pointer"
        >
          <span>Switch to {activeSuite === 'skincare' ? 'Cancer AI' : 'Skin Care'}</span>
          <ArrowLeftRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}