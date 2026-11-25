import React from 'react';
import { Activity, LogOut, Sparkles, UserCheck, LogIn, Sun, Moon, Microscope, LayoutGrid } from 'lucide-react';
import { UserProfile } from '../../services/api';

interface NavbarProps {
  onNavigate: (view: string, sectionId?: string) => void;
  currentView?: string;
  currentUser?: UserProfile | null;
  onLogout?: () => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  activeSuite?: 'oncology' | 'skincare';
  onSwitchSuite?: (suite: 'oncology' | 'skincare') => void;
}

export default function Navbar({ 
  onNavigate, 
  currentView, 
  currentUser, 
  onLogout,
  theme = 'dark',
  onToggleTheme,
  activeSuite = 'oncology',
  onSwitchSuite
}: NavbarProps) {
  const isWorkspaceView = currentView && currentView !== 'landing' && currentView !== 'auth' && currentView !== 'portal-select';

  return (
    <nav className="sticky top-0 z-50 border-b border-cyan-500/15 bg-[#040711]/85 backdrop-blur-xl px-6 py-3.5 transition-colors duration-300">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        {/* الشعار العام: SKINAI */}
        <div 
          className="flex items-center gap-3 cursor-pointer group" 
          onClick={() => onNavigate('landing')}
        >
          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-teal-500 to-cyan-400 rounded-xl blur opacity-40 group-hover:opacity-75 transition duration-300"></div>
            <div className="relative bg-[#080f20] border border-cyan-400/40 p-2 rounded-xl flex items-center justify-center">
              <Activity className="w-5 h-5 text-cyan-400" />
            </div>
          </div>
          <div>
            <span className="text-xl font-black tracking-tight text-white">
              SKIN<span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-cyan-400">AI</span>
            </span>
            <span className="hidden sm:inline-block ml-2 text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              Dual AI Suite
            </span>
          </div>
        </div>

        {/* في حالة الدخول للنظام: يظهر سويتش التبديل السريع بين الموديلين بأنيميشن */}
        {isWorkspaceView && onSwitchSuite ? (
          <div className="hidden md:flex items-center gap-2 bg-slate-950/90 p-1 rounded-2xl border border-slate-800">
            <button
              onClick={() => onSwitchSuite('oncology')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSuite === 'oncology'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Microscope className="w-3.5 h-3.5" />
              <span>Skin Cancer Suite</span>
            </button>

            <button
              onClick={() => onSwitchSuite('skincare')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSuite === 'skincare'
                  ? 'bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Skin Care Suite</span>
            </button>

            <button
              onClick={() => onNavigate('portal-select')}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-400 hover:text-cyan-400 flex items-center gap-1 cursor-pointer"
              title="Back to Suite Selector"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="hidden md:flex items-center gap-8 text-xs uppercase tracking-wider text-slate-300 font-semibold">
            <button onClick={() => onNavigate('landing', 'home')} className="hover:text-cyan-400 transition-colors cursor-pointer">
              Choose Track
            </button>
            <button onClick={() => onNavigate('landing', 'features')} className="hover:text-cyan-400 transition-colors cursor-pointer">
              Dual Architecture
            </button>
          </div>
        )}

        {/* الأزرار اليمنى + معلومات المستخدم + زرار الثيم */}
        <div className="flex items-center gap-2.5">
          {currentUser && (
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-cyan-500/20 text-xs">
              <UserCheck className="w-3.5 h-3.5 text-teal-400" />
              <span className="font-bold text-white">{currentUser.full_name}</span>
              <span className="font-mono text-[10px] text-cyan-400">({currentUser.user_code})</span>
            </div>
          )}

          {onToggleTheme && (
            <button
              onClick={onToggleTheme}
              className="medvolve-card px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-bold text-slate-200 hover:text-cyan-400 cursor-pointer"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-cyan-600" />}
            </button>
          )}

          {currentUser ? (
            <>
              {!isWorkspaceView && (
                <button
                  onClick={() => onNavigate('portal-select')}
                  className="glow-btn text-slate-950 text-xs font-black uppercase tracking-wider px-4 py-2 rounded-full cursor-pointer"
                >
                  Switch Suite
                </button>
              )}
              <button 
                onClick={onLogout}
                className="flex items-center gap-1.5 text-slate-300 hover:text-rose-400 text-xs font-semibold px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-rose-500/40 transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </>
          ) : (
            <>
              <button 
                onClick={() => onNavigate('auth')}
                className="text-slate-300 hover:text-cyan-400 text-xs font-bold px-3 py-2 flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-4 h-4" /> Login
              </button>
              <button 
                onClick={() => onNavigate('auth')}
                className="glow-btn text-slate-950 text-xs font-black uppercase tracking-wider px-5 py-2.5 rounded-full flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> Sign Up
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}