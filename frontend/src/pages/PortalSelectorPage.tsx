import React from 'react';
import { Microscope, Sparkles, ChevronRight, Layers, ShieldCheck } from 'lucide-react';
import { UserProfile } from '@/services/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ShineBorder } from '@/components/ui/shine-border';
import type { LandingSubMode } from './LandingPage';

interface PortalSelectorPageProps {
  currentUser: UserProfile;
  onSelectWorkspace: (suite: 'oncology' | 'skincare') => void;
  onSelectLandingSubMode: (mode: LandingSubMode) => void;
}

export default function PortalSelectorPage({
  currentUser,
  onSelectWorkspace,
  onSelectLandingSubMode,
}: PortalSelectorPageProps) {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 md:py-14">
      <div className="mx-auto max-w-2xl space-y-2.5 text-center">
        <div className="inline-flex items-center gap-2">
          <Badge variant="violet">
            <ShieldCheck className="h-3 w-3" /> Active Session • {currentUser.user_code}
          </Badge>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Choose Your Clinical Workspace
        </h1>
        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
          Signed in as <span className="font-semibold text-foreground">{currentUser.full_name}</span>.
          Open either specialized diagnostic suite or preview its clinical overview.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card
          onClick={() => onSelectWorkspace('oncology')}
          className="group relative flex cursor-pointer flex-col justify-between space-y-6 p-6 sm:p-7"
        >
          <ShineBorder shineColor={['#38BDF8', '#A78BFA', '#8B5CF6']} />
          <div className="space-y-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-violet-300/25 bg-[#140B24] dark:border-white/15">
              <img
                src="/oncology-hero.jpg"
                alt="Dermoscopic pigmented lesion sample for Oncology workspace"
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#140B24]/75 via-transparent to-[#140B24]/20"
              />
              <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-[#140B24]/75 text-[#38BDF8] backdrop-blur-md">
                  <Microscope className="h-4 w-4" />
                </div>
                <Badge variant="cyan" className="border-sky-300/45 bg-[#140B24]/85 text-[#7DD3FC] dark:border-sky-300/45 dark:bg-[#140B24]/85 dark:text-[#7DD3FC]">
                  AUC 88.9% • Grad-CAM
                </Badge>
              </div>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-extrabold tracking-tight text-foreground">
                Oncology Lesion Suite
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Screen dermoscopic &amp; clinical mole scans with OpenCV Quality Gate, calibrated
                malignancy probability, interactive Grad-CAM wipe maps, and A4 PDF reports.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectLandingSubMode('oncology');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] hover:underline dark:text-[#38BDF8] cursor-pointer"
            >
              <Layers className="h-3.5 w-3.5" /> Oncology Overview
            </button>
            <Button size="sm">
              <span>Open Oncology Console</span>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </Button>
          </div>
        </Card>

        <Card
          onClick={() => onSelectWorkspace('skincare')}
          className="group relative flex cursor-pointer flex-col justify-between space-y-6 p-6 sm:p-7"
        >
          <ShineBorder shineColor={['#A78BFA', '#8B5CF6', '#34D399']} />
          <div className="space-y-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-violet-300/25 bg-[#140B24] dark:border-white/15">
              <img
                src="/skincare-hero.webp"
                alt="Clinical skincare serum formulation sample for SkinCare workspace"
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#140B24]/75 via-transparent to-[#140B24]/20"
              />
              <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-[#140B24]/75 text-[#A78BFA] backdrop-blur-md">
                  <Sparkles className="h-4 w-4" />
                </div>
                <Badge variant="violet" className="border-violet-300/45 bg-[#140B24]/85 text-[#DDD6FE] dark:border-violet-300/45 dark:bg-[#140B24]/85 dark:text-[#DDD6FE]">
                  Accepted Acc 88.2% • v4
                </Badge>
              </div>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-extrabold tracking-tight text-foreground">
                SkinCare &amp; Acne Suite
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Analyze facial blemishes across 6 calibrated classes, measure CIELAB erythema &amp;
                sebum biomarkers, apply pregnancy-safe retinoid filtering, and export AM/PM PDF plans.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectLandingSubMode('skincare');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:underline dark:text-[#A78BFA] cursor-pointer"
            >
              <Layers className="h-3.5 w-3.5" /> SkinCare Overview
            </button>
            <Button size="sm">
              <span>Open SkinCare Console</span>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
