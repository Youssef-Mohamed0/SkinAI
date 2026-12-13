import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  Activity,
  Scan,
  Layers,
  Sliders,
  MapPin,
  User,
  CheckCircle2,
  FileDown,
  AlertTriangle,
  GripVertical,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
} from 'lucide-react';
import { AnalysisResultData } from '../services/api';
import { escapeHtml, safeImageSrc } from '../utils/html';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

interface ResultsPageProps {
  onBack: () => void;
  resultData: AnalysisResultData | null;
  originalImageUrl: string | null;
}

const ABCDE_CRITERIA = [
  {
    letter: 'A',
    label: 'Asymmetry',
    detail: 'One half of the lesion does not mirror the other across any bisection axis.',
  },
  {
    letter: 'B',
    label: 'Border',
    detail: 'Edges appear notched, scalloped, blurred, or poorly demarcated from normal skin.',
  },
  {
    letter: 'C',
    label: 'Color',
    detail: 'Multiple shades present (tan, brown, black, red, white, or blue-gray zones).',
  },
  {
    letter: 'D',
    label: 'Diameter',
    detail: 'Lesion exceeds 6 mm across, though early atypical melanomas can be smaller.',
  },
  {
    letter: 'E',
    label: 'Evolving',
    detail: 'Any recent change in size, shape, elevation, color, bleeding, or itching.',
  },
] as const;

export default function ResultsPage({
  onBack,
  resultData,
  originalImageUrl,
}: ResultsPageProps) {
  const reduceMotion = useReducedMotion();
  const wipeContainerRef = useRef<HTMLDivElement | null>(null);
  const gradcamOverlayRef = useRef<HTMLImageElement | null>(null);
  const wipeDividerRef = useRef<HTMLDivElement | null>(null);
  const wipeReadoutRef = useRef<HTMLSpanElement | null>(null);
  const wipeRangeRef = useRef<HTMLInputElement | null>(null);
  const wipePercentRef = useRef<number>(55);
  const isDraggingWipeRef = useRef<boolean>(false);

  const [viewMode, setViewMode] = useState<'wipe' | 'blend' | 'split'>('wipe');
  const [heatmapOpacity, setHeatmapOpacity] = useState<number>(85);
  const [activeAbcde, setActiveAbcde] = useState<string>('A');
  const [pdfWarning, setPdfWarning] = useState<string | null>(null);

  const applyWipeVisual = useCallback((pct: number) => {
    const clamped = Math.round(Math.min(100, Math.max(0, pct)));
    wipePercentRef.current = clamped;
    if (gradcamOverlayRef.current) {
      gradcamOverlayRef.current.style.clipPath = `inset(0 ${100 - clamped}% 0 0)`;
    }
    if (wipeDividerRef.current) {
      wipeDividerRef.current.style.transform = `translateX(${clamped}%)`;
    }
    if (wipeRangeRef.current) {
      wipeRangeRef.current.value = String(clamped);
    }
    if (wipeReadoutRef.current) {
      wipeReadoutRef.current.textContent = `${clamped}% Grad-CAM / ${100 - clamped}% Original`;
    }
  }, []);

  useEffect(() => {
    if (viewMode === 'wipe') {
      applyWipeVisual(wipePercentRef.current);
    }
  }, [viewMode, resultData, applyWipeVisual]);

  const fallbackReportId = useMemo(
    () => `SKN-${Math.floor(1000 + Math.random() * 9000)}`,
    []
  );
  const reportId = resultData?.record_id
    ? `SKN-${String(resultData.record_id).padStart(4, '0')}`
    : fallbackReportId;

  if (!resultData || !resultData.analysis) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <Card className="text-center">
          <CardContent className="space-y-4 p-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface-elevated text-muted-foreground">
              <Scan className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-foreground">No Active Scan Loaded</h2>
              <p className="text-xs text-muted-foreground">
                Please run a new lesion scan or select a saved record from your archive.
              </p>
            </div>
            <Button onClick={onBack} className="min-h-[44px] px-6">
              Start New Scan
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { authenticity, classification, gradcam_overlay_base64, original_image_base64 } =
    resultData.analysis;
  const isMalignant = classification.prediction === 'Malignant';
  const isUncertain = Boolean(classification.is_uncertain);
  const qualityIssues = authenticity.quality_checks?.issues || [];
  const qualityChecks = authenticity.quality_checks;
  const baseOriginalImg =
    original_image_base64 || originalImageUrl || gradcam_overlay_base64 || '';
  const gradcamImg = gradcam_overlay_base64 || baseOriginalImg;
  const reportDate = resultData.timestamp || new Date().toLocaleString();

  const malignantProb = Math.min(100, Math.max(0, classification.malignant_probability));
  const benignProb = Number((100 - malignantProb).toFixed(1));
  const thresholdPercent = Math.min(
    100,
    Math.max(0, classification.calibrated_threshold ?? 45.4)
  );

  const noteText =
    classification.clinical_note ||
    (isMalignant
      ? 'High-priority morphological features detected. Immediate clinical dermatological biopsy/examination is strongly advised.'
      : 'Lesion morphology aligns with benign patterns. Continue periodic self-monitoring via longitudinal archive.');
  const isArabicNote = /[\u0600-\u06FF]/.test(noteText);

  const activeCriterion =
    ABCDE_CRITERIA.find((item) => item.letter === activeAbcde) ?? ABCDE_CRITERIA[0];

  // Semi-circle gauge geometry (cx=130, cy=125, r=96)
  const gaugeRadius = 96;
  const gaugeArcLength = Math.PI * gaugeRadius;
  const gaugeDashOffset = gaugeArcLength * (1 - malignantProb / 100);
  const thresholdTheta = Math.PI * (1 - thresholdPercent / 100);
  const tickInnerX = 130 + (gaugeRadius - 11) * Math.cos(thresholdTheta);
  const tickInnerY = 125 - (gaugeRadius - 11) * Math.sin(thresholdTheta);
  const tickOuterX = 130 + (gaugeRadius + 11) * Math.cos(thresholdTheta);
  const tickOuterY = 125 - (gaugeRadius + 11) * Math.sin(thresholdTheta);
  const tickLabelX = 130 + (gaugeRadius + 22) * Math.cos(thresholdTheta);
  const tickLabelY = Math.max(12, 125 - (gaugeRadius + 22) * Math.sin(thresholdTheta));

  const gaugeStrokeColor = isMalignant
    ? 'url(#gaugeGradRose)'
    : isUncertain
    ? 'url(#gaugeGradAmber)'
    : 'url(#gaugeGradViolet)';

  const updateWipeFromClientX = (clientX: number) => {
    const el = wipeContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    applyWipeVisual(pct);
  };

  const handleWipePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingWipeRef.current = true;
    updateWipeFromClientX(e.clientX);
  };

  const handleWipePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingWipeRef.current) return;
    updateWipeFromClientX(e.clientX);
  };

  const handleWipePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingWipeRef.current) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      isDraggingWipeRef.current = false;
    }
  };

  // Official A4 clinical PDF report export
  const handleExportPDF = () => {
    setPdfWarning(null);
    const printWindow = window.open('', '_blank', 'width=950,height=1100');
    if (!printWindow) {
      setPdfWarning('Pop-ups are blocked by your browser. Please allow pop-ups to export the clinical PDF report.');
      return;
    }

    const riskColor = isMalignant ? '#E11D48' : isUncertain ? '#D97706' : '#059669';
    const riskBg = isMalignant ? '#FFE4E6' : isUncertain ? '#FEF3C7' : '#D1FAE5';
    const riskText = classification.risk_level || (isMalignant ? 'HIGH RISK' : 'LOW RISK');
    const pdfNoteText =
      classification.clinical_note ||
      (isMalignant
        ? 'High-priority atypical features detected. Clinical dermatologist evaluation and dermoscopy advised.'
        : 'Morphology aligns with typical benign parameters. Continue periodic self-monitoring.');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>SkinAI_Clinical_Report_${escapeHtml(reportId)}</title>
        <style>
          @page { size: A4; margin: 14mm; }
          * { box-sizing: border-box; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
          body { margin: 0; padding: 0; color: #0F172A; background: #FFFFFF; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #6D28D9; padding-bottom: 14px; margin-bottom: 20px; }
          .brand { display: flex; align-items: center; gap: 10px; }
          .brand-badge { background: #6D28D9; color: white; font-weight: 900; padding: 8px 12px; border-radius: 8px; font-size: 18px; letter-spacing: 1px; }
          .brand-title h1 { margin: 0; font-size: 20px; color: #0F172A; font-weight: 800; }
          .brand-title p { margin: 2px 0 0; font-size: 11px; color: #64748B; text-transform: uppercase; letter-spacing: 0.5px; }
          .report-meta { text-align: right; font-size: 12px; color: #334155; }
          .report-meta strong { color: #0F172A; }

          .section-title { font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #6D28D9; margin: 18px 0 8px; border-bottom: 1px solid #E2E8F0; padding-bottom: 4px; }
          
          .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px; }
          .meta-item span { display: block; font-size: 10px; color: #64748B; text-transform: uppercase; font-weight: 700; }
          .meta-item strong { display: block; font-size: 13px; color: #0F172A; margin-top: 3px; word-break: break-word; }

          .diagnosis-banner { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-radius: 12px; background: ${riskBg}; border: 2px solid ${riskColor}; margin-top: 12px; }
          .diag-main span { font-size: 11px; text-transform: uppercase; font-weight: 800; color: ${riskColor}; }
          .diag-main h2 { margin: 4px 0 0; font-size: 26px; font-weight: 900; color: ${riskColor}; }
          .diag-metrics { display: flex; gap: 24px; text-align: right; }
          .diag-metrics div span { display: block; font-size: 10px; color: #475569; text-transform: uppercase; font-weight: 700; }
          .diag-metrics div strong { font-size: 20px; color: #0F172A; font-weight: 900; }

          .note-box { margin-top: 10px; padding: 10px 14px; border-radius: 8px; background: #F8FAFC; border: 1px solid #CBD5E1; font-size: 12px; color: #1E293B; }

          .images-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 10px; }
          .img-card { border: 1px solid #CBD5E1; border-radius: 10px; padding: 10px; text-align: center; background: #F8FAFC; }
          .img-card h4 { margin: 0 0 8px; font-size: 12px; color: #1E293B; text-transform: uppercase; }
          .img-card img { width: 100%; max-height: 230px; object-fit: contain; border-radius: 8px; background: #020617; }
          .img-card p { margin: 6px 0 0; font-size: 10px; color: #64748B; }

          .telemetry-table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
          .telemetry-table th, .telemetry-table td { border: 1px solid #E2E8F0; padding: 8px 12px; text-align: left; }
          .telemetry-table th { background: #F1F5F9; color: #334155; font-size: 11px; text-transform: uppercase; }

          .abcde-box { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 8px; }
          .abcde-item { border: 1px solid #E2E8F0; background: #F8FAFC; border-radius: 8px; padding: 8px; text-align: center; }
          .abcde-item strong { display: block; font-size: 15px; color: #0891B2; }
          .abcde-item span { font-size: 10px; color: #475569; font-weight: 600; }

          .disclaimer { margin-top: 22px; padding: 12px; border-radius: 8px; background: #FFFBEB; border: 1px solid #FDE68A; font-size: 10.5px; color: #92400E; line-height: 1.5; }
          .footer { margin-top: 18px; padding-top: 10px; border-top: 1px solid #E2E8F0; display: flex; justify-content: space-between; font-size: 10px; color: #64748B; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">
            <div class="brand-badge">SKIN AI</div>
            <div class="brand-title">
              <h1>Medvolve Assistive Dermatology Report</h1>
              <p>Calibrated Oncology Screening &amp; Grad-CAM Visual Explainability</p>
            </div>
          </div>
          <div class="report-meta">
            <div><strong>Report ID:</strong> ${escapeHtml(reportId)}</div>
            <div><strong>Date:</strong> ${escapeHtml(reportDate)}</div>
          </div>
        </div>

        <div class="section-title">1. Patient &amp; Scan Metadata</div>
        <div class="meta-grid">
          <div class="meta-item">
            <span>Patient Identifier</span>
            <strong>${escapeHtml(resultData.patient_tag || 'Patient #01')}</strong>
          </div>
          <div class="meta-item">
            <span>Anatomical Site</span>
            <strong>${escapeHtml(resultData.body_site || 'Unspecified')}</strong>
          </div>
          <div class="meta-item">
            <span>Source Image File</span>
            <strong>${escapeHtml(resultData.filename)}</strong>
          </div>
          <div class="meta-item">
            <span>Image Quality Gate</span>
            <strong>${escapeHtml(authenticity.status_label)} (${escapeHtml(authenticity.score)}%)</strong>
          </div>
        </div>

        <div class="section-title">2. Primary Neural Classification Summary</div>
        <div class="diagnosis-banner">
          <div class="diag-main">
            <span>AI Diagnostic Risk Category • ${escapeHtml(riskText)}</span>
            <h2>${escapeHtml(classification.prediction.toUpperCase())}</h2>
          </div>
          <div class="diag-metrics">
            <div>
              <span>Malignant Probability</span>
              <strong>${escapeHtml(classification.malignant_probability)}%</strong>
            </div>
            <div>
              <span>Benign Probability</span>
              <strong>${escapeHtml((100 - classification.malignant_probability).toFixed(2))}%</strong>
            </div>
            <div>
              <span>Decision Confidence</span>
              <strong>${escapeHtml(classification.confidence_percent)}%</strong>
            </div>
          </div>
        </div>
        <div class="note-box">
          <strong>Clinical Note:</strong> ${escapeHtml(pdfNoteText)}
        </div>
        ${qualityIssues.length > 0 ? `
          <div class="note-box" style="background:#FFFBEB;border-color:#FDE68A;color:#92400E;direction:rtl;">
            <strong>Quality Gate Notices:</strong>
            <ul style="margin:6px 0 0;padding-right:18px;">
              ${qualityIssues.map((iss) => `<li>${escapeHtml(iss)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        <div class="section-title">3. Visual Explainability (Original vs. Grad-CAM Activation Map)</div>
        <div class="images-grid">
          <div class="img-card">
            <h4>Original Dermoscopic / Clinical Input</h4>
            <img src="${escapeHtml(safeImageSrc(baseOriginalImg) || safeImageSrc(gradcamImg))}" alt="Original Lesion" />
            <p>Oriented optical capture submitted for neural screening.</p>
          </div>
          <div class="img-card">
            <h4>Grad-CAM Saliency Activation Overlay</h4>
            <img src="${escapeHtml(safeImageSrc(gradcamImg))}" alt="Grad-CAM Overlay" />
            <p>Warm regions (Red/Yellow) localize high gradient activation driving the model output.</p>
          </div>
        </div>

        <div class="section-title">4. Detailed Pipeline Telemetry</div>
        <table class="telemetry-table">
          <thead>
            <tr>
              <th>Pipeline Stage</th>
              <th>Module Architecture</th>
              <th>Output Metric</th>
              <th>Clinical Interpretation</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Stage 1: Optical Quality Gate</strong></td>
              <td>OpenCV Sharpness, Exposure &amp; Noise Gate</td>
              <td>${escapeHtml(authenticity.score)}% Quality Score</td>
              <td>${authenticity.is_authentic ? 'Verified optical image clarity, contrast, and resolution.' : 'Warning: Low optical quality detected (check focus, lighting, or resolution).'}</td>
            </tr>
            <tr>
              <td><strong>Stage 2: Lesion Classifier</strong></td>
              <td>Calibrated MobileNetV2 (HAM10000 + PAD-UFES-20)</td>
              <td>${escapeHtml(classification.malignant_probability)}% Malignancy Risk</td>
              <td>${isMalignant ? 'High-priority atypical features detected. Dermatologist dermoscopy evaluation advised.' : isUncertain ? 'Borderline score near calibrated threshold. Clinical review recommended.' : 'Morphology aligns with typical benign parameters.'}</td>
            </tr>
          </tbody>
        </table>

        <div class="section-title">5. Clinical ABCDE Correlation Checklist (For Physician Use)</div>
        <div class="abcde-box">
          <div class="abcde-item"><strong>A</strong><span>Asymmetry</span></div>
          <div class="abcde-item"><strong>B</strong><span>Border Irregularity</span></div>
          <div class="abcde-item"><strong>C</strong><span>Color Variation</span></div>
          <div class="abcde-item"><strong>D</strong><span>Diameter &gt; 6mm</span></div>
          <div class="abcde-item"><strong>E</strong><span>Evolving Over Time</span></div>
        </div>

        <div class="disclaimer">
          <strong>MEDICAL DISCLAIMER:</strong> This report is generated by an assistive AI system (SkinAI Medvolve v2.6) for educational and research decision support only. It does NOT constitute a definitive histopathologic diagnosis. Final diagnostic and treatment decisions must be made by a qualified dermatologist.
        </div>

        <div class="footer">
          <span>Generated by SkinAI Medvolve v2.6 • Longitudinal SQLite Telemetry</span>
          <span>Attending Physician Signature: ___________________________</span>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 350);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Action Bar */}
      <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:pb-5">
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
          <Button variant="outline" onClick={onBack} className="min-h-[44px] shrink-0">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            <span>New Scan</span>
          </Button>

          <Button onClick={handleExportPDF} className="min-h-[44px] px-4 font-bold sm:hidden">
            <FileDown className="h-4 w-4" aria-hidden="true" />
            <span>Export PDF</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 lg:flex-1">
          <Badge variant="outline" className="h-7 rounded-lg px-2.5 font-mono text-[11px] tabular-nums sm:h-9 sm:rounded-xl sm:px-3 sm:text-xs">
            {reportId}
          </Badge>
          {resultData.patient_tag && (
            <Badge variant="default" className="h-7 max-w-[210px] rounded-lg px-2.5 text-[11px] sm:h-9 sm:max-w-none sm:rounded-xl sm:px-3 sm:text-xs">
              <User className="h-3 w-3 shrink-0 text-[#6D28D9] dark:text-[#A78BFA] sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              <span className="truncate">{resultData.patient_tag}</span>
            </Badge>
          )}
          {resultData.body_site && (
            <Badge variant="violet" className="h-7 rounded-lg px-2.5 text-[11px] sm:h-9 sm:rounded-xl sm:px-3 sm:text-xs">
              <MapPin className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              <span>{resultData.body_site}</span>
            </Badge>
          )}
        </div>

        <div className="hidden items-center gap-2.5 sm:flex">
          <span className="hidden font-mono text-xs text-muted-foreground lg:inline">
            {resultData.filename}
          </span>
          <Button onClick={handleExportPDF} className="min-h-[44px] px-5 font-bold">
            <FileDown className="h-4 w-4" aria-hidden="true" />
            <span>Export Clinical PDF Report</span>
          </Button>
        </div>
      </header>

      {pdfWarning && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-[#FFFBEB] px-4 py-3 text-xs font-medium text-[#92400E] dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{pdfWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setPdfWarning(null)}
            aria-label="Dismiss PDF warning"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-amber-200/60 dark:hover:bg-amber-500/20 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Interactive Grad-CAM Explainability Workbench */}
        <div className="lg:col-span-6">
          <Card>
            <CardHeader className="pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Layers className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
                  <span>Grad-CAM Visual Explainability</span>
                </CardTitle>
                <Badge variant="outline" className="font-mono text-[10px]">
                  CONV_LAYER: ACTIVE
                </Badge>
              </div>
              <CardDescription>
                Inspect regions driving the neural malignancy score across Original and Grad-CAM views.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <Tabs
                value={viewMode}
                onValueChange={(v) => setViewMode(v as 'wipe' | 'blend' | 'split')}
              >
                <TabsList className="grid h-auto w-full grid-cols-3">
                  <TabsTrigger
                    value="wipe"
                    className="min-w-0 px-1.5 text-[11px] sm:px-3 sm:text-xs"
                  >
                    Wipe Slider
                  </TabsTrigger>
                  <TabsTrigger
                    value="blend"
                    className="min-w-0 px-1.5 text-[11px] sm:px-3 sm:text-xs"
                  >
                    Opacity
                  </TabsTrigger>
                  <TabsTrigger
                    value="split"
                    className="min-w-0 px-1.5 text-[11px] sm:px-3 sm:text-xs"
                  >
                    Side-by-Side
                  </TabsTrigger>
                </TabsList>

                {/* Mode 1: Interactive Wipe Comparison (Default) */}
                <TabsContent value="wipe" className="space-y-3">
                  <div
                    ref={wipeContainerRef}
                    dir="ltr"
                    onPointerDown={handleWipePointerDown}
                    onPointerMove={handleWipePointerMove}
                    onPointerUp={handleWipePointerUp}
                    onPointerCancel={handleWipePointerUp}
                    className="relative aspect-square w-full touch-none select-none overflow-hidden rounded-2xl border border-border bg-muted cursor-ew-resize"
                  >
                    <img
                      src={baseOriginalImg}
                      alt="Original Dermoscopic Capture"
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                    <img
                      ref={gradcamOverlayRef}
                      src={gradcamImg}
                      alt="Grad-CAM Activation Overlay"
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover"
                    />

                    {/* Corner Labels */}
                    <span className="pointer-events-none absolute start-3 top-3 rounded-lg border border-white/20 bg-slate-950/80 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
                      Grad-CAM
                    </span>
                    <span className="pointer-events-none absolute end-3 top-3 rounded-lg border border-white/20 bg-slate-950/80 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
                      Original
                    </span>

                    {/* Vertical Divider & Handle (GPU transform-only) */}
                    <div
                      ref={wipeDividerRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                    >
                      <div className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_8px_rgba(15,23,42,0.5)]" />
                      <div className="glass-surface absolute left-0 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-0.5 rounded-full text-foreground shadow-lg">
                        <ChevronLeft className="h-2.5 w-2.5" />
                        <GripVertical className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#A78BFA]" />
                        <ChevronRight className="h-2.5 w-2.5" />
                      </div>
                    </div>
                  </div>

                  {/* Keyboard & Precision Synced Wipe Range Input */}
                  <div className="clinical-subcard space-y-2 rounded-xl p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="gradcam-wipe-slider" className="font-medium text-foreground">
                        Wipe Split Position
                      </label>
                      <span
                        ref={wipeReadoutRef}
                        className="font-mono font-semibold tabular-nums text-[#6D28D9] dark:text-[#A78BFA]"
                      />
                    </div>
                    <input
                      ref={wipeRangeRef}
                      id="gradcam-wipe-slider"
                      type="range"
                      min={0}
                      max={100}
                      defaultValue={55}
                      onChange={(e) => applyWipeVisual(Number(e.target.value))}
                      aria-label="Grad-CAM wipe comparison slider"
                      className="h-2 w-full cursor-pointer accent-[#6D28D9] dark:accent-[#A78BFA]"
                    />
                  </div>
                </TabsContent>

                {/* Mode 2: Opacity Overlay */}
                <TabsContent value="blend" className="space-y-3">
                  <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border bg-muted">
                    <img
                      src={baseOriginalImg}
                      alt="Original Base"
                      className="h-full w-full object-cover"
                    />
                    <img
                      src={gradcamImg}
                      alt="Grad-CAM Overlay"
                      style={{ opacity: heatmapOpacity / 100 }}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </div>

                  <div className="clinical-subcard space-y-2 rounded-xl p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor="gradcam-opacity-slider"
                        className="flex items-center gap-1.5 font-medium text-foreground"
                      >
                        <Sliders className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
                        <span>Heatmap Layer Opacity</span>
                      </label>
                      <span className="font-mono font-semibold tabular-nums text-[#6D28D9] dark:text-[#A78BFA]">
                        {heatmapOpacity}%
                      </span>
                    </div>
                    <input
                      id="gradcam-opacity-slider"
                      type="range"
                      min={0}
                      max={100}
                      value={heatmapOpacity}
                      onChange={(e) => setHeatmapOpacity(Number(e.target.value))}
                      aria-label="Heatmap layer opacity slider"
                      className="h-2 w-full cursor-pointer accent-[#6D28D9] dark:accent-[#A78BFA]"
                    />
                  </div>
                </TabsContent>

                {/* Mode 3: Side-by-Side */}
                <TabsContent value="split">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-muted-foreground">
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Original Input
                      </span>
                      <div className="aspect-square overflow-hidden rounded-2xl border border-border bg-muted">
                        <img
                          src={baseOriginalImg}
                          alt="Original"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#6D28D9] dark:text-[#A78BFA]">
                        <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                        Grad-CAM Activation
                      </span>
                      <div className="aspect-square overflow-hidden rounded-2xl border border-border bg-muted">
                        <img
                          src={gradcamImg}
                          alt="Grad-CAM"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Warm zones (red/amber) localize higher gradient saliency driving the calibrated classification decision.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Diagnostic Telemetry Cards */}
        <div className="space-y-5 lg:col-span-6">
          {/* 1. Primary Neural Classification + SVG Radial Gauge */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Activity className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
                  <span>Neural Risk Classification</span>
                </CardTitle>
                <Badge variant={isMalignant ? 'rose' : isUncertain ? 'amber' : 'emerald'}>
                  {classification.risk_level || (isMalignant ? 'HIGH RISK' : 'LOW RISK')}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              {isUncertain && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-[#FFFBEB] p-3.5 text-xs font-medium text-[#92400E] dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Borderline prediction near calibrated threshold (
                    <span className="font-mono font-semibold tabular-nums">
                      {thresholdPercent}%
                    </span>
                    ). Clinical review is strongly advised.
                  </span>
                </div>
              )}

              {/* Animated SVG Semi-Circle Radial Gauge */}
              <div className="clinical-subcard flex flex-col items-center rounded-2xl p-4 sm:p-5">
                <svg
                  viewBox="0 0 260 155"
                  role="img"
                  aria-label={`Malignant probability gauge: ${malignantProb}% against ${thresholdPercent}% calibrated threshold`}
                  className="h-auto w-full max-w-[270px]"
                >
                  <defs>
                    <linearGradient id="gaugeGradViolet" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#8B5CF6" />
                      <stop offset="100%" stopColor="#34D399" />
                    </linearGradient>
                    <linearGradient id="gaugeGradAmber" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#A78BFA" />
                      <stop offset="100%" stopColor="#FBBF24" />
                    </linearGradient>
                    <linearGradient id="gaugeGradRose" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#8B5CF6" />
                      <stop offset="100%" stopColor="#FB7185" />
                    </linearGradient>
                  </defs>

                  {/* Translucent Lavender Glass Track */}
                  <path
                    d="M 34 125 A 96 96 0 0 1 226 125"
                    fill="none"
                    stroke="rgba(167, 139, 250, 0.22)"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />

                  {/* Animated Value Arc */}
                  <motion.path
                    d="M 34 125 A 96 96 0 0 1 226 125"
                    fill="none"
                    stroke={gaugeStrokeColor}
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={gaugeArcLength}
                    initial={
                      reduceMotion
                        ? { strokeDashoffset: gaugeDashOffset }
                        : { strokeDashoffset: gaugeArcLength }
                    }
                    animate={{ strokeDashoffset: gaugeDashOffset }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.85, ease: [0.16, 1, 0.3, 1] }
                    }
                  />

                  {/* Calibrated Threshold Marker Tick */}
                  <line
                    x1={tickInnerX}
                    y1={tickInnerY}
                    x2={tickOuterX}
                    y2={tickOuterY}
                    stroke="hsl(var(--foreground))"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <text
                    x={tickLabelX}
                    y={tickLabelY}
                    textAnchor="middle"
                    className="fill-foreground font-mono text-[9px] font-semibold"
                  >
                    Threshold {thresholdPercent}%
                  </text>

                  {/* Center Numeric Readout */}
                  <text
                    x="130"
                    y="102"
                    textAnchor="middle"
                    className="fill-foreground font-mono text-[28px] font-bold tabular-nums"
                  >
                    {malignantProb}%
                  </text>
                  <text
                    x="130"
                    y="122"
                    textAnchor="middle"
                    className="fill-muted-foreground font-sans text-[10px] font-semibold uppercase tracking-wider"
                  >
                    Malignant Probability
                  </text>

                  {/* Scale End Labels */}
                  <text
                    x="34"
                    y="146"
                    textAnchor="middle"
                    className="fill-muted-foreground font-mono text-[10px]"
                  >
                    0%
                  </text>
                  <text
                    x="226"
                    y="146"
                    textAnchor="middle"
                    className="fill-muted-foreground font-mono text-[10px]"
                  >
                    100%
                  </text>
                </svg>

                <div className="mt-2 grid w-full grid-cols-3 gap-2 border-t border-border pt-3 text-center">
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground">Prediction</p>
                    <p
                      className={cn(
                        'mt-0.5 text-sm font-bold',
                        isMalignant
                          ? 'text-[#BE123C] dark:text-rose-400'
                          : isUncertain
                          ? 'text-[#92400E] dark:text-amber-300'
                          : 'text-[#047857] dark:text-emerald-400'
                      )}
                    >
                      {classification.prediction}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground">Benign</p>
                    <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#047857] dark:text-emerald-400">
                      {benignProb}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground">Confidence</p>
                    <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-foreground">
                      {classification.confidence_percent}%
                    </p>
                  </div>
                </div>
              </div>

              {/* Clinical Note Card */}
              <div
                dir={isArabicNote ? 'rtl' : 'ltr'}
                className={cn(
                  'clinical-subcard flex items-start gap-2.5 rounded-xl p-3.5 text-xs leading-relaxed text-foreground',
                  isArabicNote && 'font-arabic'
                )}
              >
                {isMalignant ? (
                  <ShieldAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#BE123C] dark:text-rose-400"
                    aria-hidden="true"
                  />
                ) : isUncertain ? (
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#92400E] dark:text-amber-300"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400"
                    aria-hidden="true"
                  />
                )}
                <span>{noteText}</span>
              </div>
            </CardContent>
          </Card>

          {/* 2. OpenCV Image Quality Gate Card */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Scan className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
                  <span>OpenCV Image Quality Gate</span>
                </CardTitle>
                <Badge variant={authenticity.is_authentic ? 'emerald' : 'amber'}>
                  {authenticity.status_label}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <p className="font-mono text-3xl font-bold tabular-nums text-foreground">
                  {authenticity.score}%
                </p>
                <p className="text-xs text-muted-foreground">Optical Capture Integrity Score</p>
              </div>

              {qualityChecks && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="clinical-subcard rounded-xl p-2.5">
                    <span className="block text-[10px] font-medium text-muted-foreground">
                      Resolution
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-semibold tabular-nums text-foreground">
                      {qualityChecks.resolution}
                    </span>
                  </div>
                  <div className="clinical-subcard rounded-xl p-2.5">
                    <span className="block text-[10px] font-medium text-muted-foreground">
                      Sharpness
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-semibold tabular-nums text-foreground">
                      {qualityChecks.sharpness_laplacian}
                    </span>
                  </div>
                  <div className="clinical-subcard rounded-xl p-2.5">
                    <span className="block text-[10px] font-medium text-muted-foreground">
                      Brightness
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-semibold tabular-nums text-foreground">
                      {qualityChecks.brightness_mean}
                    </span>
                  </div>
                  <div className="clinical-subcard rounded-xl p-2.5">
                    <span className="block text-[10px] font-medium text-muted-foreground">
                      Contrast SD
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-semibold tabular-nums text-foreground">
                      {qualityChecks.contrast_std}
                    </span>
                  </div>
                </div>
              )}

              {qualityIssues.length > 0 && (
                <ul
                  dir="rtl"
                  className="font-arabic space-y-1.5 rounded-xl border border-amber-300 bg-[#FFFBEB] p-3.5 text-xs font-medium text-[#92400E] dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300"
                >
                  {qualityIssues.map((issue, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* 3. ABCDE Clinical Inspection Reference */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <CheckCircle2
                  className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]"
                  aria-hidden="true"
                />
                <span>ABCDE Clinical Inspection Reference</span>
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="grid grid-cols-5 gap-1 sm:gap-2" role="tablist" aria-label="ABCDE criteria">
                {ABCDE_CRITERIA.map((item) => {
                  const selected = activeAbcde === item.letter;
                  return (
                    <button
                      key={item.letter}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveAbcde(item.letter)}
                      className={cn(
                        'min-h-[56px] rounded-xl border p-1.5 sm:p-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer',
                        selected
                          ? 'border-[#6D28D9] bg-violet-500/15 text-foreground dark:border-[#A78BFA]/60 dark:bg-violet-500/25 dark:text-white'
                          : 'glass-subtle text-foreground hover:border-violet-400/50'
                      )}
                    >
                      <div className="font-mono text-base font-bold text-[#6D28D9] dark:text-[#A78BFA]">
                        {item.letter}
                      </div>
                      <div className="mt-0.5 truncate text-[9px] sm:text-[10px] font-medium text-muted-foreground">
                        {item.label}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="clinical-subcard rounded-xl px-3.5 py-2.5 text-xs text-muted-foreground">
                <strong className="font-semibold text-foreground">
                  {activeCriterion.letter} — {activeCriterion.label}:
                </strong>{' '}
                {activeCriterion.detail}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
