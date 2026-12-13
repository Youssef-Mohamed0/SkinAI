import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Upload,
  FileImage,
  AlertCircle,
  Loader2,
  UserCheck,
  MapPin,
  CheckCircle2,
  Info,
  RotateCcw,
} from 'lucide-react';
import { analyzeSkinImage, AnalysisResultData, UserProfile } from '../services/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn, validateClinicalImageFile } from '@/lib/utils';
import { ScanOverlay } from '@/components/ui/scan-overlay';

interface NewAnalysisPageProps {
  onAnalyzeComplete: (result: AnalysisResultData, originalImageUrl: string) => void;
  currentUser: UserProfile;
}

type BodySiteValue =
  | 'Head / Neck'
  | 'Anterior Chest / Abdomen'
  | 'Upper Back / Torso'
  | 'Upper Extremity (Arm/Hand)'
  | 'Lower Extremity (Leg/Foot)'
  | 'Palms / Soles';

interface BodySiteOption {
  value: BodySiteValue;
  shortLabel: string;
  viewLabel: string;
  hotspots: { cx: number; cy: number; view: 'anterior' | 'posterior' }[];
}

const BODY_SITE_OPTIONS: BodySiteOption[] = [
  {
    value: 'Head / Neck',
    shortLabel: 'Head / Neck',
    viewLabel: 'Anterior & Posterior',
    hotspots: [
      { cx: 70, cy: 36, view: 'anterior' },
      { cx: 210, cy: 36, view: 'posterior' },
    ],
  },
  {
    value: 'Anterior Chest / Abdomen',
    shortLabel: 'Chest / Abdomen',
    viewLabel: 'Anterior View',
    hotspots: [{ cx: 70, cy: 102, view: 'anterior' }],
  },
  {
    value: 'Upper Back / Torso',
    shortLabel: 'Upper Back / Torso',
    viewLabel: 'Posterior View',
    hotspots: [{ cx: 210, cy: 96, view: 'posterior' }],
  },
  {
    value: 'Upper Extremity (Arm/Hand)',
    shortLabel: 'Upper Extremity',
    viewLabel: 'Arms / Hands',
    hotspots: [
      { cx: 29, cy: 112, view: 'anterior' },
      { cx: 111, cy: 112, view: 'anterior' },
      { cx: 169, cy: 112, view: 'posterior' },
      { cx: 251, cy: 112, view: 'posterior' },
    ],
  },
  {
    value: 'Lower Extremity (Leg/Foot)',
    shortLabel: 'Lower Extremity',
    viewLabel: 'Legs / Thighs',
    hotspots: [
      { cx: 54, cy: 196, view: 'anterior' },
      { cx: 86, cy: 196, view: 'anterior' },
      { cx: 194, cy: 196, view: 'posterior' },
      { cx: 226, cy: 196, view: 'posterior' },
    ],
  },
  {
    value: 'Palms / Soles',
    shortLabel: 'Palms / Soles',
    viewLabel: 'Acral Regions',
    hotspots: [
      { cx: 23, cy: 148, view: 'anterior' },
      { cx: 117, cy: 148, view: 'anterior' },
      { cx: 52, cy: 258, view: 'anterior' },
      { cx: 88, cy: 258, view: 'anterior' },
    ],
  },
];

const PHOTO_GUIDELINES = [
  'Use natural, even lighting with minimal flash glare',
  'Hold steady for sharp focus on lesion border detail',
  'Center the lesion so it occupies 50–70% of the frame',
  'Minimum resolution ≥ 224px (JPG, PNG, or WebP)',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function NewAnalysisPage({
  onAnalyzeComplete,
  currentUser,
}: NewAnalysisPageProps) {
  const reduceMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const submittedPreviewRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef<boolean>(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [patientTag, setPatientTag] = useState<string>(
    `${currentUser.full_name} (${currentUser.user_code})`
  );
  const [bodySite, setBodySite] = useState<BodySiteValue>('Upper Back / Torso');
  const [hoveredSite, setHoveredSite] = useState<BodySiteValue | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    previewUrlRef.current = previewUrl;
  }, [previewUrl]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
      if (previewUrlRef.current && !submittedPreviewRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const applySelectedFile = (file: File) => {
    const validationError = validateClinicalImageFile(file);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    submittedPreviewRef.current = false;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setErrorMsg(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      applySelectedFile(file);
    }
  };

  const handleDragEnter = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      applySelectedFile(file);
    }
  };

  const handleClearFile = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    submittedPreviewRef.current = false;
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleStartAnalysis = async () => {
    if (!selectedFile || !previewUrl) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const resultData = await analyzeSkinImage(
        selectedFile,
        patientTag,
        bodySite,
        controller.signal
      );
      if (!isMountedRef.current || controller.signal.aborted) return;
      submittedPreviewRef.current = true;
      onAnalyzeComplete(resultData, previewUrl);
    } catch (err: unknown) {
      if (!isMountedRef.current || (err instanceof DOMException && err.name === 'AbortError')) {
        return;
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to connect to the AI inference server. Please verify the backend is running on port 8000.';
      setErrorMsg(message);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  };

  const handleRegionKeyDown = (e: React.KeyboardEvent, site: BodySiteValue) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setBodySite(site);
    }
  };

  const isRegionActive = (site: BodySiteValue) => bodySite === site;
  const isRegionHighlighted = (site: BodySiteValue) => hoveredSite === site;

  const regionFillClass = (site: BodySiteValue) =>
    cn(
      'transition-colors duration-150 cursor-pointer focus:outline-none',
      isRegionActive(site)
        ? 'fill-[#6D28D9]/25 stroke-[#6D28D9] dark:fill-[#8B5CF6]/30 dark:stroke-[#A78BFA]'
        : isRegionHighlighted(site)
        ? 'fill-[#6D28D9]/15 stroke-[#6D28D9]/70 dark:fill-[#8B5CF6]/20 dark:stroke-[#A78BFA]/70'
        : 'fill-violet-500/[0.06] stroke-violet-400/35 hover:fill-[#6D28D9]/10 hover:stroke-[#6D28D9]/60 dark:fill-white/[0.05] dark:stroke-white/25 dark:hover:fill-[#8B5CF6]/20 dark:hover:stroke-[#A78BFA]/70'
    );

  const selectedOption = BODY_SITE_OPTIONS.find((opt) => opt.value === bodySite);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="flex flex-col justify-between gap-3 border-b border-border pb-5 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="teal" className="font-mono">
              Pipeline v2.6 • {currentUser.user_code}
            </Badge>
            <span className="text-xs text-muted-foreground">
              Dual-Model Optical Quality Gate &amp; Calibrated Classifier
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            New Dermoscopic / Clinical Scan
          </h1>
          <p className="text-xs text-muted-foreground">
            Automatically archived under{' '}
            <strong className="font-semibold text-foreground">{currentUser.full_name}</strong>
            &apos;s longitudinal diagnostic history.
          </p>
        </div>
      </header>

      {errorMsg && (
        <div
          role="alert"
          dir="auto"
          className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-[#BE123C] dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Scan Metadata & Interactive Anatomical Body-Map */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-sm">
                <UserCheck className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
                <span>Scan Label &amp; Case Identifier</span>
              </CardTitle>
              <CardDescription>
                Assign a clinical tag or follow-up lesion label for archive lookup.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <label htmlFor="scan-patient-tag" className="sr-only">
                Scan Label / Case Tag
              </label>
              <input
                id="scan-patient-tag"
                type="text"
                value={patientTag}
                onChange={(e) => setPatientTag(e.target.value)}
                placeholder="e.g., Follow-up Mole #1"
                className="glass-subtle h-11 w-full rounded-xl px-3.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
                    <span>Anatomical Body Location</span>
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Click an anatomical zone on the clinical map or select a site pill below.
                  </CardDescription>
                </div>
                <Badge variant="violet" className="font-medium">
                  Selected: {bodySite}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
              {/* Dual-View Anatomical SVG (Anterior + Posterior) */}
              <div className="clinical-subcard flex flex-col items-center rounded-2xl p-4 sm:col-span-6">
                <svg
                  viewBox="0 0 280 284"
                  role="group"
                  aria-label="Interactive anatomical body map with anterior and posterior views"
                  className="h-auto w-full max-w-[270px] select-none"
                >
                  {/* View Labels */}
                  <text
                    x="70"
                    y="14"
                    textAnchor="middle"
                    className="fill-muted-foreground font-mono text-[9px] font-semibold uppercase tracking-wider"
                  >
                    Anterior
                  </text>
                  <text
                    x="210"
                    y="14"
                    textAnchor="middle"
                    className="fill-muted-foreground font-mono text-[9px] font-semibold uppercase tracking-wider"
                  >
                    Posterior
                  </text>
                  <line
                    x1="140"
                    y1="20"
                    x2="140"
                    y2="270"
                    stroke="hsl(var(--border))"
                    strokeDasharray="3 3"
                  />

                  {/* ========= ANTERIOR VIEW ========= */}
                  {/* Head / Neck */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Select Head / Neck (Anterior)"
                    aria-pressed={isRegionActive('Head / Neck')}
                    onClick={() => setBodySite('Head / Neck')}
                    onKeyDown={(e) => handleRegionKeyDown(e, 'Head / Neck')}
                    onMouseEnter={() => setHoveredSite('Head / Neck')}
                    onMouseLeave={() => setHoveredSite(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <circle cx="70" cy="36" r="14" strokeWidth="1.5" className={regionFillClass('Head / Neck')} />
                    <rect x="63" y="49" width="14" height="10" rx="3" strokeWidth="1.5" className={regionFillClass('Head / Neck')} />
                  </g>

                  {/* Anterior Chest / Abdomen */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Select Anterior Chest / Abdomen"
                    aria-pressed={isRegionActive('Anterior Chest / Abdomen')}
                    onClick={() => setBodySite('Anterior Chest / Abdomen')}
                    onKeyDown={(e) => handleRegionKeyDown(e, 'Anterior Chest / Abdomen')}
                    onMouseEnter={() => setHoveredSite('Anterior Chest / Abdomen')}
                    onMouseLeave={() => setHoveredSite(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <path
                      d="M46 62 C46 59 94 59 94 62 L90 144 C90 148 50 148 50 144 Z"
                      strokeWidth="1.5"
                      className={regionFillClass('Anterior Chest / Abdomen')}
                    />
                    <line
                      x1="54"
                      y1="96"
                      x2="86"
                      y2="96"
                      stroke="hsl(var(--border))"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                    />
                  </g>

                  {/* Upper Extremity (Arms - Anterior) */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Select Upper Extremity (Arm/Hand)"
                    aria-pressed={isRegionActive('Upper Extremity (Arm/Hand)')}
                    onClick={() => setBodySite('Upper Extremity (Arm/Hand)')}
                    onKeyDown={(e) => handleRegionKeyDown(e, 'Upper Extremity (Arm/Hand)')}
                    onMouseEnter={() => setHoveredSite('Upper Extremity (Arm/Hand)')}
                    onMouseLeave={() => setHoveredSite(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <path
                      d="M44 64 L31 68 L20 136 L30 138 L42 84 Z"
                      strokeWidth="1.5"
                      className={regionFillClass('Upper Extremity (Arm/Hand)')}
                    />
                    <path
                      d="M96 64 L109 68 L120 136 L110 138 L98 84 Z"
                      strokeWidth="1.5"
                      className={regionFillClass('Upper Extremity (Arm/Hand)')}
                    />
                  </g>

                  {/* Lower Extremity (Legs - Anterior) */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Select Lower Extremity (Leg/Foot)"
                    aria-pressed={isRegionActive('Lower Extremity (Leg/Foot)')}
                    onClick={() => setBodySite('Lower Extremity (Leg/Foot)')}
                    onKeyDown={(e) => handleRegionKeyDown(e, 'Lower Extremity (Leg/Foot)')}
                    onMouseEnter={() => setHoveredSite('Lower Extremity (Leg/Foot)')}
                    onMouseLeave={() => setHoveredSite(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <path
                      d="M50 148 L68 148 L63 248 L47 248 Z"
                      strokeWidth="1.5"
                      className={regionFillClass('Lower Extremity (Leg/Foot)')}
                    />
                    <path
                      d="M72 148 L90 148 L93 248 L77 248 Z"
                      strokeWidth="1.5"
                      className={regionFillClass('Lower Extremity (Leg/Foot)')}
                    />
                  </g>

                  {/* Palms / Soles (Anterior) */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Select Palms / Soles"
                    aria-pressed={isRegionActive('Palms / Soles')}
                    onClick={() => setBodySite('Palms / Soles')}
                    onKeyDown={(e) => handleRegionKeyDown(e, 'Palms / Soles')}
                    onMouseEnter={() => setHoveredSite('Palms / Soles')}
                    onMouseLeave={() => setHoveredSite(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <ellipse cx="23" cy="148" rx="6" ry="9" strokeWidth="1.5" className={regionFillClass('Palms / Soles')} />
                    <ellipse cx="117" cy="148" rx="6" ry="9" strokeWidth="1.5" className={regionFillClass('Palms / Soles')} />
                    <ellipse cx="53" cy="259" rx="9" ry="5.5" strokeWidth="1.5" className={regionFillClass('Palms / Soles')} />
                    <ellipse cx="87" cy="259" rx="9" ry="5.5" strokeWidth="1.5" className={regionFillClass('Palms / Soles')} />
                  </g>

                  {/* ========= POSTERIOR VIEW ========= */}
                  {/* Head / Neck (Posterior) */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Select Head / Neck (Posterior)"
                    aria-pressed={isRegionActive('Head / Neck')}
                    onClick={() => setBodySite('Head / Neck')}
                    onKeyDown={(e) => handleRegionKeyDown(e, 'Head / Neck')}
                    onMouseEnter={() => setHoveredSite('Head / Neck')}
                    onMouseLeave={() => setHoveredSite(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <circle cx="210" cy="36" r="14" strokeWidth="1.5" className={regionFillClass('Head / Neck')} />
                    <rect x="203" y="49" width="14" height="10" rx="3" strokeWidth="1.5" className={regionFillClass('Head / Neck')} />
                  </g>

                  {/* Upper Back / Torso (Posterior) */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Select Upper Back / Torso"
                    aria-pressed={isRegionActive('Upper Back / Torso')}
                    onClick={() => setBodySite('Upper Back / Torso')}
                    onKeyDown={(e) => handleRegionKeyDown(e, 'Upper Back / Torso')}
                    onMouseEnter={() => setHoveredSite('Upper Back / Torso')}
                    onMouseLeave={() => setHoveredSite(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <path
                      d="M186 62 C186 59 234 59 234 62 L230 144 C230 148 190 148 190 144 Z"
                      strokeWidth="1.5"
                      className={regionFillClass('Upper Back / Torso')}
                    />
                    <line
                      x1="210"
                      y1="66"
                      x2="210"
                      y2="136"
                      stroke="hsl(var(--border))"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                    />
                  </g>

                  {/* Upper Extremity (Posterior) */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Select Upper Extremity (Posterior)"
                    aria-pressed={isRegionActive('Upper Extremity (Arm/Hand)')}
                    onClick={() => setBodySite('Upper Extremity (Arm/Hand)')}
                    onKeyDown={(e) => handleRegionKeyDown(e, 'Upper Extremity (Arm/Hand)')}
                    onMouseEnter={() => setHoveredSite('Upper Extremity (Arm/Hand)')}
                    onMouseLeave={() => setHoveredSite(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <path
                      d="M184 64 L171 68 L160 136 L170 138 L182 84 Z"
                      strokeWidth="1.5"
                      className={regionFillClass('Upper Extremity (Arm/Hand)')}
                    />
                    <path
                      d="M236 64 L249 68 L260 136 L250 138 L238 84 Z"
                      strokeWidth="1.5"
                      className={regionFillClass('Upper Extremity (Arm/Hand)')}
                    />
                  </g>

                  {/* Lower Extremity (Posterior) */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Select Lower Extremity (Posterior)"
                    aria-pressed={isRegionActive('Lower Extremity (Leg/Foot)')}
                    onClick={() => setBodySite('Lower Extremity (Leg/Foot)')}
                    onKeyDown={(e) => handleRegionKeyDown(e, 'Lower Extremity (Leg/Foot)')}
                    onMouseEnter={() => setHoveredSite('Lower Extremity (Leg/Foot)')}
                    onMouseLeave={() => setHoveredSite(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <path
                      d="M190 148 L208 148 L203 248 L187 248 Z"
                      strokeWidth="1.5"
                      className={regionFillClass('Lower Extremity (Leg/Foot)')}
                    />
                    <path
                      d="M212 148 L230 148 L233 248 L217 248 Z"
                      strokeWidth="1.5"
                      className={regionFillClass('Lower Extremity (Leg/Foot)')}
                    />
                  </g>

                  {/* Palms / Soles (Posterior feet) */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Select Palms / Soles (Posterior)"
                    aria-pressed={isRegionActive('Palms / Soles')}
                    onClick={() => setBodySite('Palms / Soles')}
                    onKeyDown={(e) => handleRegionKeyDown(e, 'Palms / Soles')}
                    onMouseEnter={() => setHoveredSite('Palms / Soles')}
                    onMouseLeave={() => setHoveredSite(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <ellipse cx="163" cy="148" rx="6" ry="9" strokeWidth="1.5" className={regionFillClass('Palms / Soles')} />
                    <ellipse cx="257" cy="148" rx="6" ry="9" strokeWidth="1.5" className={regionFillClass('Palms / Soles')} />
                    <ellipse cx="193" cy="259" rx="9" ry="5.5" strokeWidth="1.5" className={regionFillClass('Palms / Soles')} />
                    <ellipse cx="227" cy="259" rx="9" ry="5.5" strokeWidth="1.5" className={regionFillClass('Palms / Soles')} />
                  </g>

                  {/* Active Selection Pulse Markers */}
                  {selectedOption?.hotspots.map((spot, idx) => (
                    <g key={`${selectedOption.value}-${idx}`} className="pointer-events-none">
                      {!reduceMotion && (
                        <motion.circle
                          cx={spot.cx}
                          cy={spot.cy}
                          r={6}
                          fill="none"
                          stroke="#A78BFA"
                          strokeWidth={1.75}
                          initial={{ r: 5, opacity: 0.85 }}
                          animate={{ r: 14, opacity: 0 }}
                          transition={{
                            duration: 1.6,
                            repeat: Infinity,
                            ease: 'easeOut',
                          }}
                        />
                      )}
                      <circle
                        cx={spot.cx}
                        cy={spot.cy}
                        r={4.5}
                        className="fill-[#6D28D9] stroke-white dark:fill-[#A78BFA] dark:stroke-[#140B24]"
                        strokeWidth={1.5}
                      />
                    </g>
                  ))}
                </svg>
                <p className="mt-2 text-center font-mono text-[10px] text-muted-foreground">
                  {selectedOption?.viewLabel} • Anatomical Zone Locked
                </p>
              </div>

              {/* Accessible Quick-Select Anatomical Pills */}
              <div className="space-y-2.5 sm:col-span-6" role="radiogroup" aria-label="Anatomical body location options">
                {BODY_SITE_OPTIONS.map((option) => {
                  const active = bodySite === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setBodySite(option.value)}
                      onMouseEnter={() => setHoveredSite(option.value)}
                      onMouseLeave={() => setHoveredSite(null)}
                      className={cn(
                        'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-start text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer',
                        active
                          ? 'border-[#6D28D9] bg-violet-500/15 text-foreground font-semibold shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] dark:border-[#A78BFA]/60 dark:bg-violet-500/25 dark:text-white'
                          : 'glass-subtle text-foreground hover:border-violet-400/50'
                      )}
                    >
                      <span className="truncate">{option.value}</span>
                      {active && (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[#6D28D9] dark:text-[#A78BFA]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Upload Dropzone & Photo Guidelines */}
        <div className="space-y-6 lg:col-span-5">
          <Card className="h-full flex flex-col justify-between">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <FileImage className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
                <span>Lesion Image Capture</span>
              </CardTitle>
              <CardDescription>
                Upload a dermoscopic or sharp smartphone lesion photograph.
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col justify-between space-y-5">
              {!previewUrl ? (
                <label
                  onDragEnter={handleDragEnter}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    'flex min-h-[260px] flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors focus-within:ring-2 focus-within:ring-ring',
                    isDragging
                      ? 'border-[#6D28D9] bg-violet-500/15 dark:border-[#A78BFA] dark:bg-violet-500/20'
                      : 'glass-subtle border-violet-400/30 hover:border-[#6D28D9]/60 dark:border-white/20 dark:hover:border-[#A78BFA]/60'
                  )}
                >
                  <div className="glass-pill mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-[#6D28D9] dark:text-[#A78BFA]">
                    <Upload className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {isDragging ? 'Drop image to load scan' : 'Click to upload or drag & drop'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Supports Dermoscopic &amp; Clinical Images (JPG, PNG, WebP)
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              ) : (
                <div className="space-y-4">
                  <div className="relative mx-auto aspect-square max-w-sm overflow-hidden rounded-2xl border border-border bg-muted">
                    <img
                      src={previewUrl}
                      alt="Selected Lesion Preview"
                      className="h-full w-full object-cover"
                    />
                    <ScanOverlay
                      active={isLoading}
                      title="Oncology Triage"
                      steps={[
                        'OpenCV Quality Gate',
                        'MobileNetV2 Inference',
                        'Grad-CAM Saliency Map',
                      ]}
                    />
                  </div>

                  <div className="clinical-subcard flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {selectedFile?.name}
                      </p>
                      {selectedFile && (
                        <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                          {formatBytes(selectedFile.size)} • {bodySite}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleClearFile}
                      disabled={isLoading}
                      className="min-h-[36px] shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Replace</span>
                    </Button>
                  </div>

                  <Button
                    size="lg"
                    onClick={handleStartAnalysis}
                    disabled={isLoading}
                    className="min-h-[48px] w-full"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Running Neural Pipeline &amp; Grad-CAM...</span>
                      </>
                    ) : (
                      <>
                        <FileImage className="h-4 w-4" aria-hidden="true" />
                        <span>Execute Diagnostic Scan</span>
                      </>
                    )}
                  </Button>
                </div>
              )}

              {/* Clinical Capture Quality Guidelines */}
              <div className="clinical-subcard rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Info className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
                  <span>Optical Capture Guidelines</span>
                </div>
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  {PHOTO_GUIDELINES.map((guideline) => (
                    <li key={guideline} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6D28D9] dark:bg-[#A78BFA]"
                        aria-hidden="true"
                      />
                      <span>{guideline}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
