import React from 'react';
import {
  Menu,
  LogOut,
  Sparkles,
  UserCheck,
  LogIn,
  Sun,
  Moon,
  Microscope,
  LayoutGrid,
} from 'lucide-react';
import { UserProfile } from '../../services/api';
import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export interface NavbarProps {
  onNavigate: (view: string, sectionId?: string) => void;
  currentView?: string;
  currentUser?: UserProfile | null;
  onLogout?: () => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  activeSuite?: 'oncology' | 'skincare';
  onSwitchSuite?: (suite: 'oncology' | 'skincare') => void;
  onOpenMobileMenu?: () => void;
  showMobileMenuButton?: boolean;
}

export default function Navbar({
  onNavigate,
  currentView,
  currentUser,
  onLogout,
  theme = 'dark',
  onToggleTheme,
  activeSuite = 'oncology',
  onSwitchSuite,
  onOpenMobileMenu,
  showMobileMenuButton = false,
}: NavbarProps) {
  const isWorkspaceView = Boolean(
    currentView && !['landing', 'auth', 'portal-select'].includes(currentView)
  );

  return (
    <TooltipProvider delayDuration={150}>
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {showMobileMenuButton && onOpenMobileMenu && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onOpenMobileMenu}
                aria-label="Open workspace navigation"
                className="h-11 w-11 shrink-0 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </Button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="group flex min-h-[44px] items-center gap-2.5 rounded-xl px-1 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-[#0B7A70] shadow-sm transition-colors group-hover:border-teal-500/40 dark:text-teal-400">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className="h-5 w-5"
                >
                  <path
                    d="M12 4.5v15M4.5 12h15"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  <path
                    d="M6.5 12h2.4l1.4-2.8 2.4 5.6 1.6-2.8h3.2"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.72"
                  />
                </svg>
              </span>
              <span className="flex items-baseline gap-2">
                <span className="text-lg font-extrabold tracking-tight text-foreground">
                  Skin<span className="text-[#0B7A70] dark:text-teal-400">AI</span>
                </span>
                <span className="hidden rounded-md border border-border bg-surface-elevated px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground sm:inline-block">
                  Clinical Suite
                </span>
              </span>
            </button>
          </div>

          {isWorkspaceView && onSwitchSuite ? (
            <div className="hidden items-center gap-2 md:flex">
              <SegmentedControl<'oncology' | 'skincare'>
                layoutId="navbar-suite-pill"
                ariaLabel="Active clinical suite"
                value={activeSuite}
                onChange={onSwitchSuite}
                options={[
                  {
                    value: 'oncology',
                    label: 'Oncology',
                    icon: <Microscope className="h-3.5 w-3.5" />,
                  },
                  {
                    value: 'skincare',
                    label: 'SkinCare',
                    icon: <Sparkles className="h-3.5 w-3.5" />,
                  },
                ]}
              />

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => onNavigate('portal-select')}
                    aria-label="Open suite selector"
                    className="h-9 w-9 rounded-xl"
                  >
                    <LayoutGrid className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Switch suite overview</TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-6 text-xs font-semibold text-muted-foreground md:flex"
            >
              <button
                type="button"
                onClick={() => onNavigate('landing', 'home')}
                className="min-h-[36px] px-1 transition-colors hover:text-foreground cursor-pointer"
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => onNavigate('landing', 'choose-portal-section')}
                className="min-h-[36px] px-1 transition-colors hover:text-foreground cursor-pointer"
              >
                Clinical Tracks
              </button>
              <button
                type="button"
                onClick={() => onNavigate('landing', 'features')}
                className="min-h-[36px] px-1 transition-colors hover:text-foreground cursor-pointer"
              >
                Architecture
              </button>
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-2">
            {currentUser && (
              <div className="hidden items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-xs lg:flex">
                <UserCheck className="h-3.5 w-3.5 text-[#0B7A70] dark:text-teal-400" />
                <span className="max-w-[140px] truncate font-semibold text-foreground">
                  {currentUser.full_name}
                </span>
                <span
                  dir="ltr"
                  className="font-mono text-[10px] tabular-nums text-muted-foreground"
                >
                  {currentUser.user_code}
                </span>
              </div>
            )}

            {onToggleTheme && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={onToggleTheme}
                    aria-label={
                      theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                    }
                    className="h-11 w-11 rounded-xl sm:h-10 sm:w-10"
                  >
                    {theme === 'dark' ? (
                      <Sun className="h-4 w-4 text-amber-400" />
                    ) : (
                      <Moon className="h-4 w-4 text-[#0B7A70]" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                </TooltipContent>
              </Tooltip>
            )}

            {currentUser ? (
              <>
                {!isWorkspaceView && (
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={() => onNavigate('portal-select')}
                    className="min-h-[44px] px-4 sm:min-h-[38px]"
                  >
                    Workspace
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onLogout}
                  aria-label="Logout"
                  className="min-h-[44px] px-3 hover:border-rose-300 hover:text-[#BE123C] dark:hover:border-rose-500/40 dark:hover:text-rose-300 sm:min-h-[38px]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigate('auth')}
                  className="min-h-[44px] px-3 sm:min-h-[38px]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Login</span>
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => onNavigate('auth')}
                  className="min-h-[44px] px-4 sm:min-h-[38px]"
                >
                  <span>Sign Up</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>
    </TooltipProvider>
  );
}
