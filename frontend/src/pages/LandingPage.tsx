import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  Droplets,
  FileDown,
  Flame,
  Layers,
  Lock,
  Microscope,
  Pill,
  Scan,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { BentoCard, BentoGrid } from '@/components/ui/bento-grid';
import { BorderBeam } from '@/components/ui/border-beam';
import { ShineBorder } from '@/components/ui/shine-border';
import { Button } from '@/components/ui/button';
import { NumberTicker } from '@/components/ui/number-ticker';
import { SegmentedControl } from '@/components/ui/segmented-control';

export type LandingSubMode = 'gateway' | 'oncology' | 'skincare';

interface LandingPageProps {
  subMode: LandingSubMode;
  onSelectSubMode: (mode: LandingSubMode) => void;
  onEnterWorkspace: (suite: 'oncology' | 'skincare') => void;
}

function TelemetryPreview({
  mode,
  onEnterWorkspace,
}: {
  mode: 'oncology' | 'skincare';
  onEnterWorkspace: (suite: 'oncology' | 'skincare') => void;
}) {
  const isOncology = mode === 'oncology';

  return (
    <div className="glass-surface glass-interactive relative overflow-hidden rounded-2xl p-5 sm:p-6">
      <BorderBeam
        size={96}
        duration={9}
        colorFrom={isOncology ? '#38BDF8' : '#8B5CF6'}
        colorTo="#A78BFA"
      />

      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-[#6D28D9] shadow-[0_0_8px_rgba(109,40,217,0.5)] dark:bg-[#A78BFA] dark:shadow-[0_0_10px_rgba(167,139,250,0.8)]"
          />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground">
            {isOncology ? 'Oncology Telemetry' : 'SkinCare v4 Biomarkers'}
          </span>
        </div>
        <Badge variant={isOncology ? 'cyan' : 'violet'} className="font-mono text-[10px]">
          {isOncology ? 'T = CALIBRATED' : 'ABSTAIN >= 63.0%'}
        </Badge>
      </div>

      {/* Clean inline SVG clinical inspection diagram */}
      <div className="glass-subtle relative mt-4 overflow-hidden rounded-xl p-4">
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="font-mono">
            {isOncology ? 'ROI_DERMOSCOPY_01' : 'CIELAB_DERMCARE_V4'}
          </span>
          <span className="font-mono text-[#047857] dark:text-[#34D399]">
            QUALITY GATE: PASS
          </span>
        </div>

        <svg
          viewBox="0 0 320 156"
          role="img"
          aria-label={
            isOncology
              ? 'Simulated dermoscopy lesion region and Grad-CAM activation contour'
              : 'Simulated CIELAB erythema, pigmentation, and sebum distribution chart'
          }
          className="mt-3 h-36 w-full"
        >
          <defs>
            <linearGradient id="clinicalGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.08" />
            </linearGradient>
            <radialGradient id="roiHeat" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={isOncology ? '#FB7185' : '#8B5CF6'}
                stopOpacity="0.48"
              />
              <stop
                offset="60%"
                stopColor={isOncology ? '#F59E0B' : '#A78BFA'}
                stopOpacity="0.22"
              />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
            </radialGradient>
          </defs>

          {[32, 64, 96, 128].map((y) => (
            <line
              key={y}
              x1="12"
              y1={y}
              x2="308"
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.1"
              strokeDasharray="3 4"
            />
          ))}

          {isOncology ? (
            <>
              <rect
                x="14"
                y="14"
                width="132"
                height="128"
                rx="12"
                fill="url(#clinicalGrad)"
                stroke="currentColor"
                strokeOpacity="0.16"
              />
              <circle cx="80" cy="78" r="42" fill="url(#roiHeat)" />
              <path
                d="M58 76c4-18 22-26 36-18 14 7 18 26 8 38-11 13-33 13-42-1-4-6-4-12-2-19Z"
                fill="none"
                stroke="#A78BFA"
                strokeWidth="2"
              />
              <path
                d="M26 26h14M26 26v14M134 26h-14M134 26v14M26 130h14M26 130v-14M134 130h-14M134 130v-14"
                stroke="#8B5CF6"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              <rect
                x="162"
                y="18"
                width="144"
                height="54"
                rx="10"
                fill="currentColor"
                fillOpacity="0.04"
                stroke="currentColor"
                strokeOpacity="0.14"
              />
              <text
                x="174"
                y="39"
                fontSize="10"
                fill="currentColor"
                fillOpacity="0.7"
                fontFamily="monospace"
              >
                TEST AUC / SENS
              </text>
              <text
                x="174"
                y="58"
                fontSize="16"
                fontWeight="700"
                fill="#A78BFA"
                fontFamily="monospace"
              >
                88.9% / 88.6%
              </text>
              <rect
                x="162"
                y="84"
                width="144"
                height="54"
                rx="10"
                fill="currentColor"
                fillOpacity="0.04"
                stroke="currentColor"
                strokeOpacity="0.14"
              />
              <text
                x="174"
                y="105"
                fontSize="10"
                fill="currentColor"
                fillOpacity="0.7"
                fontFamily="monospace"
              >
                THRESHOLD GATE
              </text>
              <text
                x="174"
                y="124"
                fontSize="16"
                fontWeight="700"
                fill="#38BDF8"
                fontFamily="monospace"
              >
                45.4% Calibrated
              </text>
            </>
          ) : (
            <>
              <rect
                x="14"
                y="14"
                width="292"
                height="128"
                rx="12"
                fill="url(#clinicalGrad)"
                stroke="currentColor"
                strokeOpacity="0.16"
              />
              <text
                x="28"
                y="42"
                fontSize="10"
                fill="currentColor"
                fillOpacity="0.75"
                fontFamily="monospace"
              >
                ERYTHEMA (a*)
              </text>
              <rect x="130" y="32" width="156" height="10" rx="5" fill="currentColor" fillOpacity="0.12" />
              <rect x="130" y="32" width="108" height="10" rx="5" fill="#FB7185" fillOpacity="0.88" />

              <text
                x="28"
                y="72"
                fontSize="10"
                fill="currentColor"
                fillOpacity="0.75"
                fontFamily="monospace"
              >
                PIH SPOTS (b*)
              </text>
              <rect x="130" y="62" width="156" height="10" rx="5" fill="currentColor" fillOpacity="0.12" />
              <rect x="130" y="62" width="84" height="10" rx="5" fill="#A78BFA" fillOpacity="0.9" />

              <text
                x="28"
                y="102"
                fontSize="10"
                fill="currentColor"
                fillOpacity="0.75"
                fontFamily="monospace"
              >
                ACCEPTED ACC
              </text>
              <rect x="130" y="92" width="156" height="10" rx="5" fill="currentColor" fillOpacity="0.12" />
              <rect x="130" y="92" width="138" height="10" rx="5" fill="#34D399" />

              <text
                x="28"
                y="128"
                fontSize="10"
                fill="#A78BFA"
                fontFamily="monospace"
                fontWeight="700"
              >
                PREGNANCY-SAFE RETINOID FILTER: ACTIVE
              </text>
            </>
          )}
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {isOncology ? (
          <>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Test AUC
              </p>
              <p className="mt-1 font-mono text-base font-bold tabular-nums text-foreground">
                88.9%
              </p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Sensitivity
              </p>
              <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#6D28D9] dark:text-[#A78BFA]">
                88.6%
              </p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Dataset
              </p>
              <p className="mt-1 font-mono text-base font-bold tabular-nums text-foreground">
                12,313
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Accepted Acc
              </p>
              <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#6D28D9] dark:text-[#A78BFA]">
                88.2%
              </p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Coverage
              </p>
              <p className="mt-1 font-mono text-base font-bold tabular-nums text-foreground">
                84.2%
              </p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Dataset
              </p>
              <p className="mt-1 font-mono text-base font-bold tabular-nums text-foreground">
                7,807
              </p>
            </div>
          </>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 pt-1">
        <span className="text-xs text-muted-foreground">
          {isOncology
            ? 'Grad-CAM overlay + SQLite patient log'
            : 'Pharmacy trade matrix + AM/PM PDF'}
        </span>
        <Button
          type="button"
          variant="default"
          size="sm"
          onClick={() => onEnterWorkspace(mode)}
          className="shrink-0"
        >
          <span>Open Console</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </Button>
      </div>
    </div>
  );
}

export default function LandingPage({
  subMode,
  onSelectSubMode,
  onEnterWorkspace,
}: LandingPageProps) {
  const [gatewayPreviewMode, setGatewayPreviewMode] = useState<'oncology' | 'skincare'>(
    'oncology'
  );

  const subModeSelector = (
    <SegmentedControl<LandingSubMode>
      layoutId="landing-submode-pill"
      ariaLabel="Select clinical track view"
      size="md"
      className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto"
      value={subMode}
      onChange={onSelectSubMode}
      options={[
        { value: 'gateway', label: 'All Tracks' },
        {
          value: 'oncology',
          label: 'Oncology',
          icon: <Microscope className="hidden h-3.5 w-3.5 sm:inline" />,
        },
        {
          value: 'skincare',
          label: 'SkinCare',
          icon: <Sparkles className="hidden h-3.5 w-3.5 sm:inline" />,
        },
      ]}
    />
  );

  if (subMode === 'oncology') {
    return (
      <div className="min-h-dvh bg-transparent text-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-6 sm:px-6">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSelectSubMode('gateway')}
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
            <span>Back to Dual Ecosystem</span>
          </Button>
          {subModeSelector}
        </div>

        <section
          id="home"
          className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-12 lg:py-16"
        >
          <div className="space-y-6 lg:col-span-7">
            <Badge variant="cyan">
              <Microscope className="h-3.5 w-3.5" />
              <span>Track 01 • Calibrated Dermoscopy &amp; Grad-CAM</span>
            </Badge>

            <h1 className="text-balance text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              Precision Oncology Triage with{' '}
              <span className="text-[#6D28D9] dark:text-[#A78BFA]">
                Explainable Grad-CAM
              </span>
            </h1>

            <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
              Trained across 12,313 dermoscopic and clinical images from HAM10000 and PAD-UFES-20. Every upload passes an OpenCV optical quality gate before calibrated malignancy probability scoring and longitudinal SQLite tracking.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                size="lg"
                onClick={() => onEnterWorkspace('oncology')}
              >
                <span>Open Oncology Console</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Button>
              <a
                href="#how-it-works"
                className="glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-semibold text-foreground transition-colors hover:border-violet-400/50"
              >
                <Layers className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" />
                <span>Inspect Pipeline</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <TelemetryPreview mode="oncology" onEnterWorkspace={onEnterWorkspace} />
          </div>
        </section>

        <section id="features" className="border-t border-white/15 bg-violet-500/[0.04] py-16">
          <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-balance text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Validated Oncology Metrics &amp; Safeguards
              </h2>
              <p className="text-sm text-muted-foreground">
                Held-out patient-grouped evaluation metrics paired with optical input checks.
              </p>
            </div>

            <BentoGrid>
              <BentoCard
                className="md:col-span-2"
                Icon={Microscope}
                name="Calibrated Detection AUC"
                description="Evaluated on grouped patient splits across dermoscopic and clinical captures with a 45.4% calibrated triage threshold."
                badge={<Badge variant="cyan">HAM10000 + PAD-UFES-20</Badge>}
              >
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="glass-subtle rounded-xl p-3">
                    <div className="text-2xl font-extrabold text-foreground">
                      <NumberTicker value={88.9} decimalPlaces={1} />%
                    </div>
                    <p className="text-[11px] text-muted-foreground">Test AUC</p>
                  </div>
                  <div className="glass-subtle rounded-xl p-3">
                    <div className="text-2xl font-extrabold text-[#6D28D9] dark:text-[#A78BFA]">
                      <NumberTicker value={88.6} decimalPlaces={1} />%
                    </div>
                    <p className="text-[11px] text-muted-foreground">Sensitivity</p>
                  </div>
                </div>
              </BentoCard>

              <BentoCard
                className="md:col-span-2"
                Icon={Scan}
                name="OpenCV Optical Quality Gate"
                description="Rejects blurry, underexposed, low-contrast, or synthetic noise inputs before neural inference runs."
                badge={<Badge variant="violet">Pre-Inference Check</Badge>}
              >
                <div className="glass-subtle flex items-baseline justify-between rounded-xl p-3">
                  <span className="text-xs text-muted-foreground">Threshold Gate</span>
                  <span className="font-mono text-xl font-bold tabular-nums text-foreground">
                    <NumberTicker value={45.4} decimalPlaces={1} />%
                  </span>
                </div>
              </BentoCard>

              <BentoCard
                className="md:col-span-2"
                Icon={Layers}
                name="Grad-CAM Explainability"
                description="Overlays convolutional pixel activations directly over the lesion ROI with 12,313 curated training and test images."
                cta="Launch Oncology Console"
                onAction={() => onEnterWorkspace('oncology')}
                badge={<Badge variant="emerald">12,313 Images</Badge>}
              >
                <div className="glass-subtle flex items-baseline justify-between rounded-xl p-3">
                  <span className="text-xs text-muted-foreground">Corpus Volume</span>
                  <span className="font-mono text-xl font-bold tabular-nums text-foreground">
                    <NumberTicker value={12313} />
                  </span>
                </div>
              </BentoCard>
            </BentoGrid>
          </div>
        </section>

        <section id="how-it-works" className="border-t border-white/15 py-16">
          <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6">
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Three-Stage Oncology Workflow
            </h2>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Tag & Upload Capture',
                  desc: 'Assign a Patient ID and anatomical body site, then upload a dermoscopic or smartphone lesion photo.',
                },
                {
                  step: '02',
                  title: 'Optical Gate & Risk Score',
                  desc: 'OpenCV verifies resolution, sharpness, and brightness before calibrated malignancy probability is computed.',
                },
                {
                  step: '03',
                  title: 'Grad-CAM & Clinical Archive',
                  desc: 'Inspect pixel activation overlays, store longitudinal trends in SQLite, and export an A4 clinical report.',
                },
              ].map((stage) => (
                <div key={stage.step} className="glass-surface glass-interactive space-y-2.5 rounded-2xl p-6">
                  <span className="font-mono text-xs font-bold text-[#6D28D9] dark:text-[#A78BFA]">
                    STAGE {stage.step}
                  </span>
                  <h3 className="text-base font-bold text-foreground">{stage.title}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{stage.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (subMode === 'skincare') {
    return (
      <div className="min-h-dvh bg-transparent text-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-6 sm:px-6">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSelectSubMode('gateway')}
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
            <span>Back to Dual Ecosystem</span>
          </Button>
          {subModeSelector}
        </div>

        <section
          id="home"
          className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-12 lg:py-16"
        >
          <div className="space-y-6 lg:col-span-7">
            <Badge variant="violet">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Track 02 • SkinCare v4 &amp; CIELAB Biomarker Engine</span>
            </Badge>

            <h1 className="text-balance text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              Calibrated Acne Analysis &amp;{' '}
              <span className="text-[#6D28D9] dark:text-[#A78BFA]">
                Pharmacy Regimen Matrix
              </span>
            </h1>

            <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
              Built on 7,807 labeled images across ACNE04, DermNet, MSC6, and SkinIssues. Combines CIELAB redness, pigmentation, and sebum quantification with a 63.0% safety abstain threshold and pregnancy-safe retinoid filtering.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                size="lg"
                onClick={() => onEnterWorkspace('skincare')}
              >
                <span>Open SkinCare Console</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Button>
              <a
                href="#skincare-workflow"
                className="glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-semibold text-foreground transition-colors hover:border-violet-400/50"
              >
                <Pill className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" />
                <span>How Routines Work</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <TelemetryPreview mode="skincare" onEnterWorkspace={onEnterWorkspace} />
          </div>
        </section>

        <section id="features" className="border-t border-white/15 bg-violet-500/[0.04] py-16">
          <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-balance text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                SkinCare v4 Reliability &amp; Safety Matrix
              </h2>
              <p className="text-sm text-muted-foreground">
                Abstains automatically on uncertain captures rather than guessing an active treatment.
              </p>
            </div>

            <BentoGrid>
              <BentoCard
                className="md:col-span-2"
                Icon={CheckCircle2}
                name="Calibrated Selective Accuracy"
                description="Reaches 88.2% accuracy on accepted predictions (83.0% overall test accuracy) across 84.2% case coverage."
                badge={<Badge variant="violet">63.0% Abstain Gate</Badge>}
              >
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="glass-subtle rounded-xl p-3">
                    <div className="text-2xl font-extrabold text-[#6D28D9] dark:text-[#A78BFA]">
                      <NumberTicker value={88.2} decimalPlaces={1} />%
                    </div>
                    <p className="text-[11px] text-muted-foreground">Accepted Acc</p>
                  </div>
                  <div className="glass-subtle rounded-xl p-3">
                    <div className="text-2xl font-extrabold text-foreground">
                      <NumberTicker value={83.0} decimalPlaces={1} />%
                    </div>
                    <p className="text-[11px] text-muted-foreground">Test Acc</p>
                  </div>
                </div>
              </BentoCard>

              <BentoCard
                className="md:col-span-2"
                Icon={Flame}
                name="CIELAB Optical Biomarkers"
                description="Quantifies erythema redness, post-acne PIH pigmentation, sebum oiliness, and texture roughness directly from pixels."
                badge={<Badge variant="cyan">84.2% Coverage</Badge>}
              >
                <div className="glass-subtle flex items-baseline justify-between rounded-xl p-3">
                  <span className="text-xs text-muted-foreground">Training Corpus</span>
                  <span className="font-mono text-xl font-bold tabular-nums text-foreground">
                    <NumberTicker value={7807} />
                  </span>
                </div>
              </BentoCard>

              <BentoCard
                className="md:col-span-2"
                Icon={Pill}
                name="Pregnancy-Safe Pharmacy Matrix"
                description="Automatically excludes retinoids when pregnancy or nursing is selected, matching safe actives and AM/PM routines."
                cta="Launch SkinCare Console"
                onAction={() => onEnterWorkspace('skincare')}
                badge={<Badge variant="amber">Safety Filter Active</Badge>}
              >
                <p className="text-[11px] text-muted-foreground">
                  Datasets: ACNE04 • DermNet • MSC6 • SkinIssues
                </p>
              </BentoCard>
            </BentoGrid>
          </div>
        </section>

        <section id="skincare-workflow" className="border-t border-white/15 py-16">
          <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6">
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Three-Step SkinCare Workflow
            </h2>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Configure Skin Profile',
                  desc: 'Select Oily, Combination, Dry, or Sensitive skin plus pregnancy/nursing safety flags.',
                },
                {
                  step: '02',
                  title: 'CIELAB & Abstain Gate',
                  desc: 'SkinCare v4 inspects blemish morphology and triggers an abstain notice if confidence falls below 63.0%.',
                },
                {
                  step: '03',
                  title: 'Pharmacy Matrix & PDF',
                  desc: 'Review matched trade formulations, AM/PM routines, and track erythema improvement in SQLite.',
                },
              ].map((stage) => (
                <div key={stage.step} className="glass-surface glass-interactive space-y-2.5 rounded-2xl p-6">
                  <span className="font-mono text-xs font-bold text-[#6D28D9] dark:text-[#A78BFA]">
                    STEP {stage.step}
                  </span>
                  <h3 className="text-base font-bold text-foreground">{stage.title}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{stage.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-transparent text-foreground">
      {/* Hero */}
      <section
        id="home"
        className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-12 lg:py-20"
      >
        <div className="space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="violet">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Dual-Track Clinical Dermatology Platform</span>
            </Badge>
          </div>

          <h1 className="text-balance text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
            One Clinical Architecture for{' '}
            <span className="text-[#6D28D9] dark:text-[#A78BFA]">
              Oncology &amp; SkinCare
            </span>
          </h1>

          <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
            Separating pigmented lesion triage from inflammatory acne diagnostics prevents cross-domain feature confusion. Every image passes an OpenCV optical quality gate before entering its calibrated neural track.
          </p>

          <div className="pt-1">{subModeSelector}</div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="button"
              size="lg"
              onClick={() => onEnterWorkspace(gatewayPreviewMode)}
            >
              <span>
                Enter {gatewayPreviewMode === 'oncology' ? 'Oncology' : 'SkinCare'} Console
              </span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Button>
            <a
              href="#features"
              className="glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-semibold text-foreground transition-colors hover:border-violet-400/50"
            >
              <Cpu className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" />
              <span>View Verified Metrics</span>
            </a>
          </div>
        </div>

        <div className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Live Track Preview
            </span>
            <SegmentedControl<'oncology' | 'skincare'>
              layoutId="gateway-preview-pill"
              ariaLabel="Preview track telemetry"
              size="sm"
              value={gatewayPreviewMode}
              onChange={setGatewayPreviewMode}
              options={[
                { value: 'oncology', label: 'Oncology' },
                { value: 'skincare', label: 'SkinCare v4' },
              ]}
            />
          </div>
          <TelemetryPreview mode={gatewayPreviewMode} onEnterWorkspace={onEnterWorkspace} />
        </div>
      </section>

      {/* Bento Grid: Real Verified Metrics */}
      <section id="features" className="border-t border-white/15 bg-violet-500/[0.04] py-16">
        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl space-y-2">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#6D28D9] dark:text-[#A78BFA]">
                Verified Calibration &amp; Benchmarks
              </span>
              <h2 className="text-balance text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Two Purpose-Built Neural Pipelines
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
              20,120+ total labeled dermatology images across oncology and facial skincare datasets with optical pre-screening and user-isolated SQLite persistence.
            </p>
          </div>

          <BentoGrid>
            <BentoCard
              className="md:col-span-3"
              Icon={Microscope}
              name="Oncology Lesion Track"
              description="Trained on 12,313 dermoscopic and clinical images (HAM10000 + PAD-UFES-20) with OpenCV Quality Gate and Grad-CAM heatmaps."
              cta="Open Oncology Track"
              onAction={() => onSelectSubMode('oncology')}
              badge={<Badge variant="cyan">Threshold 45.4%</Badge>}
            >
              <div className="grid grid-cols-3 gap-2.5">
                <div className="glass-subtle rounded-xl p-3">
                  <div className="text-lg font-extrabold text-foreground sm:text-xl">
                    <NumberTicker value={88.9} decimalPlaces={1} />%
                  </div>
                  <p className="text-[11px] text-muted-foreground">Test AUC</p>
                </div>
                <div className="glass-subtle rounded-xl p-3">
                  <div className="text-lg font-extrabold text-[#6D28D9] dark:text-[#A78BFA] sm:text-xl">
                    <NumberTicker value={88.6} decimalPlaces={1} />%
                  </div>
                  <p className="text-[11px] text-muted-foreground">Sensitivity</p>
                </div>
                <div className="glass-subtle rounded-xl p-3">
                  <div className="text-lg font-extrabold text-foreground sm:text-xl">
                    <NumberTicker value={12313} />
                  </div>
                  <p className="text-[11px] text-muted-foreground">Images</p>
                </div>
              </div>
            </BentoCard>

            <BentoCard
              className="md:col-span-3"
              Icon={Sparkles}
              name="SkinCare v4 & Pharmacy Advisor"
              description="Trained on 7,807 images (ACNE04, DermNet, MSC6, SkinIssues) with CIELAB biomarkers, pregnancy-safe retinoid filter, and pharmacy matrix."
              cta="Open SkinCare Track"
              onAction={() => onSelectSubMode('skincare')}
              badge={<Badge variant="violet">Abstain 63.0%</Badge>}
            >
              <div className="grid grid-cols-3 gap-2.5">
                <div className="glass-subtle rounded-xl p-3">
                  <div className="text-lg font-extrabold text-[#6D28D9] dark:text-[#A78BFA] sm:text-xl">
                    <NumberTicker value={88.2} decimalPlaces={1} />%
                  </div>
                  <p className="text-[11px] text-muted-foreground">Accepted Acc</p>
                </div>
                <div className="glass-subtle rounded-xl p-3">
                  <div className="text-lg font-extrabold text-foreground sm:text-xl">
                    <NumberTicker value={83.0} decimalPlaces={1} />%
                  </div>
                  <p className="text-[11px] text-muted-foreground">Test Acc</p>
                </div>
                <div className="glass-subtle rounded-xl p-3">
                  <div className="text-lg font-extrabold text-foreground sm:text-xl">
                    <NumberTicker value={84.2} decimalPlaces={1} />%
                  </div>
                  <p className="text-[11px] text-muted-foreground">Coverage</p>
                </div>
              </div>
            </BentoCard>

            <BentoCard
              className="md:col-span-2"
              Icon={Scan}
              name="OpenCV Optical Quality Gate"
              description="Validates minimum resolution, Laplacian sharpness, exposure, contrast, and noise before neural scoring."
              badge={<Badge variant="outline">Pre-Screen</Badge>}
            />

            <BentoCard
              className="md:col-span-2"
              Icon={Droplets}
              name="CIELAB & Pregnancy Filter"
              description="Extracts objective erythema and pigmentation indices while automatically withholding retinoids when pregnancy/nursing is flagged."
              badge={<Badge variant="amber">Safety Logic</Badge>}
            />

            <BentoCard
              className="md:col-span-2"
              Icon={Database}
              name="Isolated SQLite & PDF Export"
              description="Persists longitudinal scans and routines per authenticated JWT account with clinical A4 report export."
              badge={<Badge variant="emerald">JWT + bcrypt</Badge>}
            />
          </BentoGrid>
        </div>
      </section>

      {/* Portal Selection Section */}
      <section id="choose-portal-section" className="border-t border-white/15 py-16">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6">
          <div className="max-w-2xl space-y-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#6D28D9] dark:text-[#A78BFA]">
              Direct Workspace Access
            </span>
            <h2 className="text-balance text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Choose Your Diagnostic Console
            </h2>
            <p className="text-sm text-muted-foreground">
              Explore the dedicated track overview or enter the authenticated workspace directly.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="glass-surface glass-interactive relative flex flex-col justify-between space-y-6 rounded-2xl p-6 sm:p-8">
              <ShineBorder shineColor={['#38BDF8', '#A78BFA', '#8B5CF6']} />
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="glass-subtle flex h-11 w-11 items-center justify-center rounded-xl text-[#0369A1] dark:text-[#38BDF8]">
                    <Microscope className="h-5 w-5" />
                  </div>
                  <Badge variant="cyan">Track 01 • Oncology</Badge>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-foreground">
                    Skin Cancer &amp; Lesion Triage
                  </h3>
                  <p dir="rtl" className="mt-1 font-arabic text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                    فحص الشامات والأورام الجلدية وتفسير القرار عبر Grad-CAM
                  </p>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Upload dermoscopic or clinical lesion images, verify optical quality, inspect Grad-CAM heatmaps, and monitor patient-level malignancy trends.
                </p>

                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">
                    <Layers className="h-3 w-3" /> Grad-CAM
                  </Badge>
                  <Badge variant="outline">
                    <Scan className="h-3 w-3" /> Quality Gate
                  </Badge>
                  <Badge variant="outline">
                    <FileDown className="h-3 w-3" /> A4 PDF Report
                  </Badge>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                <button
                  type="button"
                  onClick={() => onSelectSubMode('oncology')}
                  className="text-xs font-semibold text-[#0369A1] hover:underline dark:text-[#38BDF8] cursor-pointer"
                >
                  View Oncology Details
                </button>
                <Button
                  type="button"
                  onClick={() => onEnterWorkspace('oncology')}
                  className="min-h-[44px]"
                >
                  <span>Launch Oncology Console</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Button>
              </div>
            </div>

            <div className="glass-surface glass-interactive relative flex flex-col justify-between space-y-6 rounded-2xl p-6 sm:p-8">
              <ShineBorder shineColor={['#A78BFA', '#8B5CF6', '#34D399']} />
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="glass-subtle flex h-11 w-11 items-center justify-center rounded-xl text-[#6D28D9] dark:text-[#A78BFA]">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <Badge variant="violet">Track 02 • SkinCare v4</Badge>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-foreground">
                    AI SkinCare &amp; Acne Advisor
                  </h3>
                  <p dir="rtl" className="mt-1 font-arabic text-xs font-semibold text-[#6D28D9] dark:text-[#A78BFA]">
                    تشخيص الحبوب والتصبغات وبناء الروتين الصيدلاني الآمن
                  </p>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Measure erythema, pigmentation, and sebum indices with calibrated 6-class inference, 63.0% abstain protection, and pregnancy-safe pharmacy prescriptions.
                </p>

                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">
                    <Pill className="h-3 w-3" /> Pharmacy Matrix
                  </Badge>
                  <Badge variant="outline">
                    <Lock className="h-3 w-3" /> Retinoid Safety
                  </Badge>
                  <Badge variant="outline">
                    <Database className="h-3 w-3" /> Routine History
                  </Badge>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                <button
                  type="button"
                  onClick={() => onSelectSubMode('skincare')}
                  className="text-xs font-semibold text-[#6D28D9] hover:underline dark:text-[#A78BFA] cursor-pointer"
                >
                  View SkinCare Details
                </button>
                <Button
                  type="button"
                  onClick={() => onEnterWorkspace('skincare')}
                  className="min-h-[44px]"
                >
                  <span>Launch SkinCare Console</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
