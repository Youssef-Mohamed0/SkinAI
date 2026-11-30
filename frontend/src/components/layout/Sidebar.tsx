import React from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  History,
  FileBarChart,
  User,
  ShieldCheck,
  Sparkles,
  Microscope,
  FlaskConical,
  ArrowLeftRight,
} from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { SegmentedControl } from '@/components/ui/segmented-control';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

interface SidebarProps {
  currentView: string;
  activeSuite: 'oncology' | 'skincare';
  onNavigate: (view: string) => void;
  onSwitchSuite: (suite: 'oncology' | 'skincare') => void;
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
}

const ONCOLOGY_ITEMS = [
  { id: 'dashboard', label: 'Oncology Dashboard', icon: LayoutDashboard },
  { id: 'new-analysis', label: 'New Lesion Scan', icon: PlusCircle },
  { id: 'results', label: 'Grad-CAM HUD', icon: FileBarChart },
  { id: 'history', label: 'Lesion Archive (DB)', icon: History },
  { id: 'model-card', label: 'AI Model Card', icon: ShieldCheck },
  { id: 'settings', label: 'Account Settings', icon: User },
] as const;

const SKINCARE_ITEMS = [
  { id: 'skincare-dashboard', label: 'Skin Care Dashboard', icon: LayoutDashboard },
  { id: 'skincare', label: 'Acne & Blemish Scanner', icon: Sparkles },
  { id: 'skincare-ingredients', label: 'Active Ingredients Guide', icon: FlaskConical },
  { id: 'model-card', label: 'AI Model Card', icon: ShieldCheck },
  { id: 'settings', label: 'Account Settings', icon: User },
] as const;

export default function Sidebar({
  currentView,
  activeSuite,
  onNavigate,
  onSwitchSuite,
  mobileOpen = false,
  onMobileOpenChange,
}: SidebarProps) {
  const reduceMotion = useReducedMotion();
  const menuItems = activeSuite === 'skincare' ? SKINCARE_ITEMS : ONCOLOGY_ITEMS;
  const targetSuite = activeSuite === 'skincare' ? 'oncology' : 'skincare';

  const renderStatusCard = (closeOnSwitch: boolean) => (
    <div className="glass-subtle space-y-3 rounded-2xl p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="glass-pill flex h-8 w-8 items-center justify-center rounded-lg text-[#6D28D9] dark:text-[#A78BFA]">
          {activeSuite === 'skincare' ? (
            <Sparkles className="h-4 w-4" />
          ) : (
            <Microscope className="h-4 w-4" />
          )}
        </div>
        <Badge variant="emerald" className="font-mono text-[10px]">
          ONLINE
        </Badge>
      </div>

      <div>
        <p className="text-xs font-bold text-foreground">
          {activeSuite === 'skincare' ? 'SkinCare v4 (6-Class)' : 'Oncology Lesion AI'}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {activeSuite === 'skincare'
            ? 'CIELAB + 63.0% Abstain Gate'
            : 'HAM10000 + PAD-UFES-20'}
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          onSwitchSuite(targetSuite);
          if (closeOnSwitch) onMobileOpenChange?.(false);
        }}
        className="flex min-h-[38px] w-full items-center justify-between border-t border-white/15 pt-2.5 text-xs font-semibold text-[#6D28D9] transition-colors hover:text-[#5B21B6] dark:text-[#A78BFA] dark:hover:text-white cursor-pointer"
      >
        <span>Switch to {activeSuite === 'skincare' ? 'Oncology' : 'SkinCare'}</span>
        <ArrowLeftRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  const renderNavItems = (layoutId: string, closeOnClick: boolean) => (
    <nav aria-label="Workspace navigation" className="space-y-1">
      {menuItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onNavigate(item.id);
              if (closeOnClick) onMobileOpenChange?.(false);
            }}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'relative flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-start text-xs font-semibold transition-colors cursor-pointer',
              isActive
                ? 'text-foreground'
                : 'text-muted-foreground hover:bg-violet-500/10 hover:text-foreground dark:hover:bg-white/10'
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 440, damping: 36, mass: 0.85 }
                }
                className="absolute inset-0 -z-10 rounded-xl border border-violet-500/35 bg-violet-500/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.55),0_4px_16px_rgba(109,40,217,0.16)] dark:border-violet-300/35 dark:bg-violet-500/25 dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_6px_22px_rgba(139,92,246,0.3)]"
              />
            )}
            <Icon
              className={cn(
                'h-4 w-4 shrink-0',
                isActive ? 'text-[#6D28D9] dark:text-[#A78BFA]' : 'text-muted-foreground'
              )}
            />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      <aside className="glass-surface sticky top-[5.5rem] m-3 hidden h-[calc(100dvh-6.5rem)] w-64 shrink-0 flex-col justify-between rounded-2xl p-4 lg:flex">
        <div className="space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between px-2 pt-1">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {activeSuite === 'skincare' ? 'SkinCare Suite' : 'Oncology Suite'}
            </span>
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#6D28D9] shadow-[0_0_8px_rgba(109,40,217,0.55)] dark:bg-[#A78BFA] dark:shadow-[0_0_10px_rgba(167,139,250,0.8)]"
            />
          </div>

          {renderNavItems('sidebar-active-item', false)}
        </div>

        <div className="pt-4">{renderStatusCard(false)}</div>
      </aside>

      <Sheet open={Boolean(mobileOpen)} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          className="flex flex-col justify-between gap-5 overflow-y-auto p-5 lg:hidden"
        >
          <div className="space-y-5 pt-2">
            <SheetHeader className="pe-8">
              <SheetTitle>SkinAI Workspace</SheetTitle>
              <SheetDescription>
                Select a diagnostic track or workspace section.
              </SheetDescription>
            </SheetHeader>

            <SegmentedControl<'oncology' | 'skincare'>
              layoutId="sidebar-mobile-suite-pill"
              ariaLabel="Switch diagnostic suite"
              className="grid w-full grid-cols-2"
              value={activeSuite}
              onChange={(suite) => {
                onSwitchSuite(suite);
                onMobileOpenChange?.(false);
              }}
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

            {renderNavItems('sidebar-mobile-active-item', true)}
          </div>

          {renderStatusCard(true)}
        </SheetContent>
      </Sheet>
    </>
  );
}
