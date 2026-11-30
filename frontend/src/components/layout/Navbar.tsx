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
      <header className="glass-surface sticky top-2.5 z-40 mx-2 mt-2.5 rounded-2xl sm:top-3 sm:mx-3 sm:mt-3">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-2.5 sm:h-16 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            {showMobileMenuButton && onOpenMobileMenu && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onOpenMobileMenu}
                aria-label="Open workspace navigation"
                className="h-10 w-10 shrink-0 rounded-xl sm:h-11 sm:w-11 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </Button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="group flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl px-0.5 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-[44px] sm:gap-2.5 sm:px-1 cursor-pointer"
            >
              <span className="glass-subtle flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#6D28D9] transition-colors group-hover:border-violet-400/50 dark:text-[#A78BFA] sm:h-9 sm:w-9">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className="h-4 w-4 sm:h-5 sm:w-5"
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
                <span className="text-base font-extrabold tracking-tight text-foreground sm:text-lg">
                  Skin<span className="text-[#6D28D9] dark:text-[#A78BFA]">AI</span>
                </span>
                <span className="glass-pill hidden rounded-md px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground sm:inline-block">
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

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {currentUser && (
              <div className="glass-pill hidden items-center gap-2 rounded-xl px-3 py-1.5 text-xs lg:flex">
                <UserCheck className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#A78BFA]" />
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
                    className="h-10 w-10 rounded-xl"
                  >
                    {theme === 'dark' ? (
                      <Sun className="h-4 w-4 text-amber-300" />
                    ) : (
                      <Moon className="h-4 w-4 text-[#6D28D9]" />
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
                    className="h-10 px-3 sm:min-h-[38px] sm:px-4"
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
                  className="h-10 px-2.5 hover:border-rose-400/50 hover:text-[#BE123C] dark:hover:border-rose-400/50 dark:hover:text-[#FB7185] sm:min-h-[38px] sm:px-3"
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
                  className="h-10 px-2 sm:min-h-[38px] sm:px-3"
                >
                  <LogIn className="hidden h-3.5 w-3.5 sm:inline" />
                  <span>Login</span>
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => onNavigate('auth')}
                  className="h-10 px-3 sm:min-h-[38px] sm:px-4"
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
