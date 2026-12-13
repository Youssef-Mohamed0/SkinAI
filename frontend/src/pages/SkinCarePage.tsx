import React, { useState, useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Sparkles,
  Upload,
  Droplets,
  Sun,
  Moon,
  AlertTriangle,
  Loader2,
  Pill,
  Flame,
  Eye,
  RefreshCw,
  FileDown,
  Stethoscope,
  CheckCircle2,
  BarChart3,
  ShieldAlert,
  ShieldCheck,
  Check,
  X,
} from 'lucide-react';
import { analyzeSkinCareApi, SkinCareReportData, UserProfile } from '@/services/api';
import { escapeHtml, safeImageSrc } from '@/utils/html';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { validateClinicalImageFile } from '@/lib/utils';
import { ScanOverlay } from '@/components/ui/scan-overlay';

interface SkinCarePageProps {
  currentUser: UserProfile;
  initialReport?: SkinCareReportData | null;
}

const RETINOID_REGEX =
  /(adapalene|differin|marpalene|epiduo|acretin|tretinoin|retinol|retinal|retinaldehyde|isotretinoin|tazarotene|trifarotene|retin-a|retinoid|ديفرين|ماربالين|إبيدو|أكريتين|فيتامين A|فيتامين أ|ريتينويد)/i;

export default function SkinCarePage({ currentUser, initialReport = null }: SkinCarePageProps) {
  const reduceMotion = useReducedMotion();
  const [skinType, setSkinType] = useState<string>('Oily');
  const [mainConcern, setMainConcern] = useState<string>('Auto-Detect');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pdfWarning, setPdfWarning] = useState<string | null>(null);
  const [reportData, setReportData] = useState<SkinCareReportData | null>(initialReport);
  const [showAnnotated, setShowAnnotated] = useState<boolean>(true);
  const [isPregnantOrNursing, setIsPregnantOrNursing] = useState<boolean>(
    Boolean(initialReport?.skincare_report?.pregnant_or_nursing)
  );

  const isMountedRef = useRef<boolean>(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const isRetinoidItem = (text: string) => RETINOID_REGEX.test(text);

  useEffect(() => {
    setReportData(initialReport ?? null);
    setIsPregnantOrNursing(Boolean(initialReport?.skincare_report?.pregnant_or_nursing));
  }, [initialReport]);

  const skinTypes = [
    { id: 'Oily', en: 'Oily', ar: 'بشرة دهنية', desc: 'Shiny T-zone, enlarged pores, prone to pustules' },
    { id: 'Combination', en: 'Combination', ar: 'مختلطة', desc: 'Oily forehead and nose, normal or dry cheeks' },
    { id: 'Dry', en: 'Dry', ar: 'بشرة جافة', desc: 'Tight feel, flaky patches, needs barrier moisture' },
    { id: 'Sensitive', en: 'Sensitive', ar: 'حساسة', desc: 'Easily irritated, redness-prone, reactive' },
  ];

  const concerns = [
    'Auto-Detect',
    'Whitehead / Pustule',
    'Red Inflammatory Pimples',
    'Dark Spots & Acne Scars (PIH)',
    'Blackheads & Clogged Pores',
    'Redness / Eczema / Irritation',
    'Clear / Normal Skin',
  ];

  const applySelectedFile = (file: File) => {
    const validationError = validateClinicalImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setReportData(null);
    setError(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      applySelectedFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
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

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const res = await analyzeSkinCareApi(
        selectedFile,
        skinType,
        mainConcern,
        isPregnantOrNursing,
        controller.signal
      );
      if (!isMountedRef.current || controller.signal.aborted) return;
      setReportData(res);
    } catch (err: unknown) {
      if (!isMountedRef.current || (err instanceof DOMException && err.name === 'AbortError')) {
        return;
      }
      const message = err instanceof Error ? err.message : 'Failed to analyze skin care image.';
      setError(message);
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const report = reportData?.skincare_report;
  const activePregnantSafe = isPregnantOrNursing || Boolean(report?.pregnant_or_nursing);

  const safeMedications = (report?.pharmacy_medications || []).filter(
    (m) => !activePregnantSafe || !isRetinoidItem(`${m.trade_name} ${m.active} ${m.usage}`)
  );
  const safeIngredients = (report?.active_ingredients || []).filter(
    (ing) => !activePregnantSafe || !isRetinoidItem(ing)
  );
  const safeSpotTreatment = report
    ? activePregnantSafe && isRetinoidItem(report.targeted_spot_treatment)
      ? 'كريم Azelaic Acid 20% (Skinoren / Azaderm) أو Niacinamide 5% — بديل آمن أثناء الحمل والرضاعة.'
      : report.targeted_spot_treatment
    : '';
  const safeAmRoutine = (report?.am_routine || []).filter(
    (step) => !activePregnantSafe || !isRetinoidItem(step)
  );
  const safePmRoutine = (report?.pm_routine || []).map((step) =>
    activePregnantSafe && isRetinoidItem(step)
      ? 'الدهان الموضعي الآمن: كريم Azelaic Acid 20% (Skinoren / Azaderm) أو Niacinamide 5%.'
      : step
  );

  const sortedProbabilities = report?.class_probabilities
    ? Object.entries(report.class_probabilities).sort((a, b) => b[1] - a[1])
    : [];
  const qualityIssues = report?.quality_checks?.quality_checks?.issues || [];
  const abstainThreshold = report?.abstain_threshold_percent ?? 63;
  const severityBadgeVariant = (() => {
    const sev = (report?.severity || '').toLowerCase();
    if (sev.includes('out of scope') || sev.includes('barrier')) return 'rose' as const;
    if (sev.includes('abstain') || sev.includes('uncertain') || sev.includes('high')) return 'amber' as const;
    if (sev.includes('healthy') || sev.includes('maintenance')) return 'emerald' as const;
    return 'violet' as const;
  })();

  // Export official A4 PDF prescription & AM/PM regimen
  const handleExportRoutinePDF = () => {
    if (!report || !reportData) return;
    setPdfWarning(null);
    const printWin = window.open('', '_blank', 'width=950,height=1100');
    if (!printWin) {
      setPdfWarning('Pop-ups are blocked by your browser. Please allow pop-ups to export the PDF prescription.');
      return;
    }

    const reportId = reportData.record_id
      ? `DERM-${String(reportData.record_id).padStart(4, '0')}`
      : `DERM-${Math.floor(1000 + Math.random() * 9000)}`;
    const reportDate = reportData.timestamp || new Date().toLocaleString();

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>SkinAI_DermCare_Prescription_${escapeHtml(reportId)}</title>
        <style>
          @page { size: A4; margin: 12mm; }
          * { box-sizing: border-box; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; }
          body { margin: 0; padding: 0; color: #0F172A; background: #FFFFFF; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #6D28D9; padding-bottom: 12px; margin-bottom: 16px; }
          .brand { display: flex; align-items: center; gap: 10px; }
          .badge { background: #6D28D9; color: white; font-weight: 900; padding: 8px 12px; border-radius: 8px; font-size: 16px; }
          .brand h1 { margin: 0; font-size: 19px; color: #0F172A; }
          .brand p { margin: 2px 0 0; font-size: 11px; color: #64748B; }
          .meta { text-align: right; font-size: 11px; color: #334155; }
          .sec-title { font-size: 12px; font-weight: 800; text-transform: uppercase; color: #6D28D9; margin: 14px 0 6px; border-bottom: 1px solid #E2E8F0; padding-bottom: 3px; }
          .info-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 10px; font-size: 11px; }
          .info-grid span { display: block; font-size: 9px; color: #64748B; text-transform: uppercase; font-weight: 700; }
          .info-grid strong { display: block; font-size: 12px; color: #0F172A; margin-top: 2px; }
          .preg-banner { background: #FEF3C7; border: 1.5px solid #D97706; color: #92400E; padding: 8px 12px; border-radius: 8px; font-size: 11px; font-weight: 700; margin-top: 10px; direction: rtl; }
          .diag-box { background: #F5F3FF; border: 2px solid #6D28D9; border-radius: 10px; padding: 12px 16px; margin-top: 10px; display: flex; justify-content: space-between; align-items: center; }
          .diag-box h2 { margin: 0; font-size: 18px; color: #5B21B6; }
          .diag-box p { margin: 4px 0 0; font-size: 13px; font-weight: 700; color: #1E293B; }
          .imgs { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 8px; }
          .img-card { border: 1px solid #CBD5E1; border-radius: 8px; padding: 8px; text-align: center; background: #F8FAFC; }
          .img-card img { width: 100%; max-height: 170px; object-fit: contain; border-radius: 6px; background: #020617; }
          .img-card h4 { margin: 0 0 6px; font-size: 11px; color: #334155; }
          table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 11px; direction: rtl; }
          th, td { border: 1px solid #CBD5E1; padding: 7px 10px; text-align: right; }
          th { background: #F1F5F9; color: #0F172A; font-weight: 800; }
          .routines { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 8px; direction: rtl; }
          .r-card { border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px; background: #F8FAFC; }
          .r-card h4 { margin: 0 0 6px; font-size: 12px; color: #5B21B6; }
          .r-card ul { margin: 0; padding-right: 16px; font-size: 11px; line-height: 1.5; }
          .footer { margin-top: 14px; padding-top: 8px; border-top: 1px solid #E2E8F0; font-size: 10px; color: #64748B; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">
            <div class="badge">SKIN AI</div>
            <div>
              <h1>AI DermCare &amp; Acne Clinical Prescription</h1>
              <p>Personalized Blemish Analysis, Pharmacy Trade Medications &amp; AM/PM Regimen</p>
            </div>
          </div>
          <div class="meta">
            <div><strong>Prescription ID:</strong> ${escapeHtml(reportId)}</div>
            <div><strong>Patient:</strong> ${escapeHtml(currentUser.full_name)} (${escapeHtml(currentUser.user_code)})</div>
            <div><strong>Date:</strong> ${escapeHtml(reportDate)}</div>
          </div>
        </div>

        <div class="info-grid">
          <div><span>Analyzed Skin Type</span><strong>${escapeHtml(report.skin_type_analyzed)} Skin</strong></div>
          <div><span>Erythema / Redness</span><strong>${escapeHtml(report.biomarkers.erythema_redness_index)}%</strong></div>
          <div><span>PIH Dark Spots</span><strong>${escapeHtml(report.biomarkers.pigmentation_pih_index)}%</strong></div>
          <div><span>Sebum / Oiliness</span><strong>${escapeHtml(report.biomarkers.sebum_oiliness_index)}%</strong></div>
        </div>

        ${activePregnantSafe ? `
          <div class="preg-banner">
            وضع أمان الحمل والرضاعة مفعّل: تم استبعاد جميع المكونات غير المناسبة واستبدالها ببدائل آمنة (مثل Azelaic Acid / Niacinamide / Panthenol). يُنصح بمراجعة الطبيب قبل الاستخدام.
          </div>
        ` : ''}

        <div class="diag-box">
          <div>
            <h2>${escapeHtml(report.detected_condition)}</h2>
            <p>${escapeHtml(report.arabic_title)}</p>
          </div>
          <div style="text-align:right">
            <span style="font-size:10px;color:#5B21B6;font-weight:800;">AI CONFIDENCE</span>
            <div style="font-size:20px;font-weight:900;color:#0F172A;">${escapeHtml(report.confidence_percent)}%</div>
          </div>
        </div>

        <div class="imgs">
          <div class="img-card">
            <h4>Original Smartphone Capture</h4>
            <img src="${escapeHtml(safeImageSrc(report.original_image_base64))}" />
          </div>
          <div class="img-card">
            <h4>AI Blemish &amp; Erythema Target Map</h4>
            <img src="${escapeHtml(safeImageSrc(report.annotated_map_base64))}" />
          </div>
        </div>

        <div class="sec-title">Targeted Spot Treatment &amp; Active Ingredients</div>
        <div class="r-card" style="direction:rtl;margin-top:6px;">
          <p style="margin:0 0 6px;font-size:11px;"><strong>التدخل الموضعي السريع:</strong> ${escapeHtml(safeSpotTreatment)}</p>
          <p style="margin:0;font-size:11px;"><strong>المواد الفعالة:</strong> ${safeIngredients.map((ing) => escapeHtml(ing)).join(' • ')}</p>
        </div>

        <div class="sec-title">Suggested Pharmacy Medications &amp; Trade Names (الأدوية والمراهم المقترحة من الصيدلية)</div>
        <table>
          <thead>
            <tr>
              <th>اسم الدواء التجاري في الصيدلية (Trade Name)</th>
              <th>المادة الفعالة (Active Ingredient)</th>
              <th>طريقة وجرعة الاستخدام (Directions)</th>
            </tr>
          </thead>
          <tbody>
            ${safeMedications.map(m => `
              <tr>
                <td><strong style="color:#5B21B6;">${escapeHtml(m.trade_name)}</strong></td>
                <td>${escapeHtml(m.active)}</td>
                <td>${escapeHtml(m.usage)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="sec-title">Daily Skincare Regimen (الروتين اليومي الصباحي والمسائي)</div>
        <div class="routines">
          <div class="r-card">
            <h4>☀️ الروتين الصباحي (Morning AM Routine)</h4>
            <ul>
              ${safeAmRoutine.map(s => `<li>${escapeHtml(s)}</li>`).join('')}
            </ul>
          </div>
          <div class="r-card">
            <h4>🌙 الروتين المسائي (Evening PM Routine)</h4>
            <ul>
              ${safePmRoutine.map(s => `<li>${escapeHtml(s)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div class="footer">
          <span>Archived in SkinAI SQLite Database under Account ${escapeHtml(currentUser.user_code)}</span>
          <span>For educational &amp; assistive dermatological guidance • Consult a pharmacist/dermatologist before use</span>
        </div>

        <script>
          window.onload = function() { setTimeout(function() { window.print(); }, 350); };
        </script>
      </body>
      </html>
    `;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  const biomarkerItems = report
    ? [
        {
          id: 'erythema',
          label: 'Erythema',
          arLabel: 'الالتهاب والاحمرار',
          val: report.biomarkers.erythema_redness_index,
          barClass: 'bg-[#E11D48] dark:bg-[#FB7185]',
          valueClass: 'text-[#BE123C] dark:text-[#FB7185]',
        },
        {
          id: 'pih',
          label: 'PIH Pigment',
          arLabel: 'التصبغات والآثار البنية',
          val: report.biomarkers.pigmentation_pih_index,
          barClass: 'bg-[#0369A1] dark:bg-[#38BDF8]',
          valueClass: 'text-[#0369A1] dark:text-[#38BDF8]',
        },
        {
          id: 'sebum',
          label: 'Sebum Level',
          arLabel: 'الإفرازات الدهنية',
          val: report.biomarkers.sebum_oiliness_index,
          barClass: 'bg-[#6D28D9] dark:bg-[#A78BFA]',
          valueClass: 'text-[#6D28D9] dark:text-[#A78BFA]',
        },
        {
          id: 'texture',
          label: 'Skin Texture',
          arLabel: 'ملمس المسام والقشور',
          val: report.biomarkers.texture_roughness_index,
          barClass: 'bg-slate-600 dark:bg-[#D8D0E8]',
          valueClass: 'text-foreground',
        },
      ]
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 md:p-8 space-y-6">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="teal">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Dermatology &amp; Regimen Builder</span>
            </Badge>
            <Badge variant="outline" className="font-mono tabular-nums">
              Account {currentUser.user_code}
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground text-balance">
            AI Skin Care &amp; Acne Advisor
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-[66ch]">
            Analyze acne lesions, erythema, and PIH dark spots to generate calibrated pharmacy medications and daily AM/PM routines.
          </p>
        </div>

        {report && (
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <Button
              onClick={handleExportRoutinePDF}
              className="min-h-[44px] flex-1 sm:flex-initial"
            >
              <FileDown className="w-4 h-4" />
              <span>Export Routine PDF</span>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setReportData(null);
                setSelectedFile(null);
                setPreviewUrl(null);
                setError(null);
                setPdfWarning(null);
              }}
              className="min-h-[44px] flex-1 sm:flex-initial"
            >
              <RefreshCw className="w-4 h-4" />
              <span>New Skin Care Scan</span>
            </Button>
          </div>
        )}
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

      {!report ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Skin Type, Concern & Pregnancy-Safe Switch */}
          <div className="lg:col-span-6 space-y-5">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Droplets className="w-4 h-4 text-primary-text" />
                  <span>1. Select Your Skin Type</span>
                  <span className="font-arabic text-xs text-muted-foreground ms-auto" dir="rtl">
                    نوع بشرتك
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {skinTypes.map((st) => {
                    const selected = skinType === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSkinType(st.id)}
                        className={`min-h-[44px] p-4 rounded-xl text-start border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          selected
                            ? 'bg-accent border-primary text-foreground shadow-sm'
                            : 'clinical-subcard text-foreground hover:border-primary/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-foreground">{st.en}</span>
                          <span className="text-[11px] font-arabic font-semibold text-primary-text" dir="rtl">
                            {st.ar}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed">
                          {st.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Flame className="w-4 h-4 text-primary-text" />
                  <span>2. Primary Focus</span>
                  <span className="font-arabic text-xs text-muted-foreground ms-auto" dir="rtl">
                    أو اتركه Auto-Detect
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <label htmlFor="skincare-primary-concern" className="sr-only">
                  Primary Focus
                </label>
                <select
                  id="skincare-primary-concern"
                  value={mainConcern}
                  onChange={(e) => setMainConcern(e.target.value)}
                  className="glass-subtle w-full min-h-[44px] rounded-xl px-3.5 py-2.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-[#1E1136]"
                >
                  {concerns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </CardContent>
            </Card>

            {/* Pregnancy-Safe Mode Toggle Card */}
            <label
              htmlFor="pregnancy-safe-toggle"
              dir="rtl"
              className="font-arabic block rounded-2xl border border-amber-300 bg-[#FFFBEB] p-4 sm:p-5 text-[#92400E] dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200 cursor-pointer transition-colors hover:border-amber-400 dark:hover:border-amber-400/60"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#92400E] dark:text-amber-300" />
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[#92400E] dark:text-amber-200">
                      حالة الحمل أو الرضاعة (فحص سلامة الريتينويد)
                    </div>
                    <p className="text-[11px] sm:text-xs leading-relaxed text-[#92400E]/90 dark:text-amber-100/85">
                      فعّل الخيار ده لحجب مشتقات فيتامين A (Differin / Acretin / Epiduo) من الروشتة والروتين وملف الـ PDF واستبدالها ببدائل آمنة.
                    </p>
                  </div>
                </div>

                <div className="relative inline-flex items-center shrink-0">
                  <input
                    id="pregnancy-safe-toggle"
                    type="checkbox"
                    role="switch"
                    aria-checked={isPregnantOrNursing}
                    checked={isPregnantOrNursing}
                    onChange={(e) => setIsPregnantOrNursing(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span className="h-7 w-12 rounded-full border border-amber-400/70 bg-amber-200/70 transition-colors peer-checked:bg-[#92400E] peer-focus-visible:ring-2 peer-focus-visible:ring-ring dark:border-amber-400/50 dark:bg-white/15 dark:peer-checked:bg-amber-400" />
                  <span className="pointer-events-none absolute start-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5 dark:bg-white dark:peer-checked:bg-[#140B24]" />
                </div>
              </div>
            </label>
          </div>

          {/* Right Column: Drag-and-Drop Photo Upload */}
          <div className="lg:col-span-6">
            <Card className="p-6 sm:p-8 h-full flex flex-col justify-center space-y-5">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-[#BE123C] dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {!previewUrl ? (
                <label
                  htmlFor="skincare-upload-input"
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`rounded-2xl border-2 border-dashed p-8 sm:p-12 flex flex-col items-center justify-center text-center cursor-pointer transition-colors min-h-[280px] ${
                    isDragging
                      ? 'border-primary bg-accent/60'
                      : 'border-border bg-surface-elevated/50 hover:border-primary/60'
                  }`}
                >
                  <div className="p-4 rounded-2xl border border-border bg-card text-primary-text mb-4 shadow-sm">
                    <Upload className="w-7 h-7" />
                  </div>
                  <p className="text-sm font-bold text-foreground">
                    Drag &amp; drop or click to upload facial skin capture
                  </p>
                  <p className="text-xs text-muted-foreground mt-1.5 max-w-xs">
                    Natural daylight with sharp focus recommended. Automatically archived to your personal progress log.
                  </p>
                  <input
                    id="skincare-upload-input"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              ) : (
                <div className="space-y-5 text-center">
                  <div className="relative max-w-xs mx-auto aspect-square rounded-2xl border border-border overflow-hidden bg-surface-elevated">
                    <img src={previewUrl} alt="Uploaded skin preview" className="w-full h-full object-cover" />
                    <ScanOverlay
                      active={loading}
                      title="SkinCare v4 Engine"
                      steps={[
                        'OpenCV Quality Gate',
                        '6-Class Classifier v4',
                        'CIELAB Biomarkers',
                      ]}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={loading}
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewUrl(null);
                        setError(null);
                      }}
                      className="absolute top-2.5 end-2.5 z-20 min-h-[36px]"
                    >
                      Change
                    </Button>
                  </div>

                  {selectedFile && (
                    <p className="text-[11px] font-mono text-muted-foreground truncate">
                      {selectedFile.name}
                    </p>
                  )}

                  <Button
                    size="lg"
                    onClick={handleAnalyze}
                    disabled={loading}
                    className="w-full sm:w-auto min-h-[44px]"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Analyzing Biomarkers &amp; Saving...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Analyze Blemish &amp; Generate Prescription</span>
                      </>
                    )}
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Target Map Viewer, Biomarker Grid, 6-Class Probabilities */}
          <div className="lg:col-span-5 space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-xs uppercase tracking-wider text-primary-text">
                    <Eye className="w-4 h-4" />
                    <span>Blemish &amp; Erythema Map</span>
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <Tabs
                  value={showAnnotated ? 'annotated' : 'original'}
                  onValueChange={(val) => setShowAnnotated(val === 'annotated')}
                >
                  <TabsList className="w-full grid grid-cols-2">
                    <TabsTrigger value="annotated" className="min-h-[36px]">
                      AI Target Map
                    </TabsTrigger>
                    <TabsTrigger value="original" className="min-h-[36px]">
                      Original Capture
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="annotated">
                    <div className="aspect-square rounded-2xl overflow-hidden border border-border bg-surface-elevated">
                      <img
                        src={report.annotated_map_base64}
                        alt="AI Annotated Blemish Target Map"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="original">
                    <div className="aspect-square rounded-2xl overflow-hidden border border-border bg-surface-elevated">
                      <img
                        src={report.original_image_base64}
                        alt="Original Smartphone Skin Capture"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </TabsContent>
                </Tabs>

                {/* 4 Biomarker Cards Grid */}
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Optical Biomarker Indices
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {biomarkerItems.map((b) => {
                      const pct = Math.min(100, Math.max(0, b.val));
                      return (
                        <div key={b.id} className="clinical-subcard rounded-xl p-3 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-foreground truncate">
                                {b.label}
                              </div>
                              <div className="text-[10px] font-arabic text-muted-foreground" dir="rtl">
                                {b.arLabel}
                              </div>
                            </div>
                            <span className={`font-mono tabular-nums text-xs font-bold shrink-0 ${b.valueClass}`}>
                              {b.val}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden" dir="ltr">
                            <motion.div
                              className={`h-full w-full origin-left rounded-full ${b.barClass}`}
                              initial={reduceMotion ? { scaleX: pct / 100 } : { scaleX: 0 }}
                              animate={{ scaleX: pct / 100 }}
                              transition={
                                reduceMotion ? { duration: 0 } : { duration: 0.45, ease: [0.23, 1, 0.32, 1] }
                              }
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Animated 6-Class Model Probabilities */}
                {sortedProbabilities.length > 0 && (
                  <div className="pt-4 border-t border-border space-y-3" dir="ltr">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <BarChart3 className="w-3.5 h-3.5 text-primary-text" />
                        <span>6-Class Model Probabilities</span>
                      </span>
                      <Badge variant="outline" className="font-mono tabular-nums text-[10px]">
                        Abstain Threshold: {abstainThreshold}%
                      </Badge>
                    </div>

                    <div className="space-y-2.5">
                      {sortedProbabilities.map(([clsName, prob], idx) => {
                        const clamped = Math.min(100, Math.max(2, prob));
                        const meetsThreshold = prob >= abstainThreshold;
                        return (
                          <div key={clsName} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-mono">
                              <span className="text-foreground font-medium truncate pe-2">{clsName}</span>
                              <span
                                className={`tabular-nums font-bold ${
                                  meetsThreshold ? 'text-primary-text' : 'text-muted-foreground'
                                }`}
                              >
                                {prob}%
                              </span>
                            </div>
                            <div className="relative w-full h-2 rounded-full bg-muted overflow-hidden">
                              <motion.div
                                className={`h-full w-full origin-left rounded-full ${
                                  meetsThreshold
                                    ? 'bg-[#6D28D9] dark:bg-[#8B5CF6]'
                                    : 'bg-slate-400/70 dark:bg-white/25'
                                }`}
                                initial={reduceMotion ? { scaleX: clamped / 100 } : { scaleX: 0 }}
                                animate={{ scaleX: clamped / 100 }}
                                transition={
                                  reduceMotion
                                    ? { duration: 0 }
                                    : { duration: 0.45, delay: idx * 0.04, ease: [0.23, 1, 0.32, 1] }
                                }
                              />
                              <div
                                aria-hidden="true"
                                title={`Abstain threshold ${abstainThreshold}%`}
                                className="absolute top-0 bottom-0 w-0.5 bg-amber-600 dark:bg-amber-400"
                                style={{ left: `${Math.min(100, Math.max(0, abstainThreshold))}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Clinical Summary, Safety Banners, Medications & AM/PM Timeline */}
          <div className="lg:col-span-7 space-y-6">
            <Card>
              <CardContent className="p-5 sm:p-6 space-y-5">
                {/* Header Badges */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="teal" className="font-mono tabular-nums">
                      Skin Type: {report.skin_type_analyzed} • Confidence: {report.confidence_percent}%
                    </Badge>
                    {activePregnantSafe && (
                      <Badge variant="amber">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Pregnancy-Safe Mode Active</span>
                      </Badge>
                    )}
                  </div>

                  <Badge variant="emerald">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Saved to Progress DB</span>
                  </Badge>
                </div>

                {/* Clinical Status & Safety Banners */}
                {report.abstained && (
                  <div
                    role="status"
                    dir="rtl"
                    className="font-arabic rounded-2xl border border-amber-300 bg-[#FFFBEB] p-3.5 text-xs font-semibold text-[#92400E] dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200 flex items-start gap-2.5"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {report.predicted_class === 'quality_rejected'
                        ? 'الصورة لم تجتز بوابة الجودة البصرية (إضاءة أو دقة أو تشويش غير مناسب) — يُرجى إعادة التصوير بوضوح.'
                        : `الثقة أقل من الحد الآمن (${abstainThreshold}%) — امتنع الموديل عن التخمين. يُرجى إعادة التصوير بإضاءة طبيعية واضحة.`}
                    </span>
                  </div>
                )}

                {qualityIssues.length > 0 && (
                  <ul
                    dir="rtl"
                    className="font-arabic rounded-2xl border border-amber-300 bg-[#FFFBEB] p-3.5 text-xs text-[#92400E] dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200 space-y-1"
                  >
                    {qualityIssues.map((iss, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{iss}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {report.out_of_scope && (
                  <div
                    role="alert"
                    dir="rtl"
                    className="font-arabic rounded-2xl border border-rose-300 bg-rose-50 p-3.5 text-xs font-semibold text-[#BE123C] dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200 flex items-start gap-2.5"
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      الصورة خارج نطاق العناية بالحبوب (Out of Scope) — يُنصح بمراجعة طبيب جلدية مباشرة.
                    </span>
                  </div>
                )}

                {report.predicted_class === 'clear_skin' && !report.abstained && (
                  <div
                    role="status"
                    dir="rtl"
                    className="font-arabic rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs font-semibold text-[#047857] dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200 flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      البشرة تبدو صافية وصحية — الروتين المقترح وقائي فقط بدون أدوية حبوب.
                    </span>
                  </div>
                )}

                {activePregnantSafe && (
                  <div
                    role="status"
                    dir="rtl"
                    className="font-arabic rounded-2xl border border-amber-300 bg-[#FEF3C7] p-4 text-xs leading-relaxed text-[#92400E] dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200 flex items-start gap-3"
                  >
                    <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-[#92400E] dark:text-amber-300" />
                    <div>
                      <strong className="block mb-0.5">وضع أمان الحمل والرضاعة مفعّل:</strong>
                      تم استبعاد جميع مشتقات فيتامين A والريتينويدات من الأدوية والروتين والـ PDF واستبدالها ببدائل آمنة؛ يُفضّل استشارة الطبيب قبل أي علاج موضعي.
                    </div>
                  </div>
                )}

                {/* Clinical Verdict & Abstain Gate Status Strip */}
                <div className="clinical-subcard flex flex-wrap items-center justify-between gap-2.5 rounded-2xl p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {report.abstained ? (
                      <Badge variant="amber" className="font-mono font-bold tabular-nums">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>ABSTAINED &lt; {abstainThreshold}%</span>
                      </Badge>
                    ) : report.out_of_scope ? (
                      <Badge variant="rose" className="font-mono font-bold tabular-nums">
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>OUT OF SCOPE</span>
                      </Badge>
                    ) : (
                      <Badge variant="emerald" className="font-mono font-bold tabular-nums">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>ACCEPTED ≥ {abstainThreshold}%</span>
                      </Badge>
                    )}

                    {report.severity && (
                      <Badge variant={severityBadgeVariant}>
                        <span>Severity: {report.severity}</span>
                      </Badge>
                    )}
                  </div>

                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    Confidence {report.confidence_percent}% vs {abstainThreshold}% gate
                  </span>
                </div>

                {/* Condition Headline & Arabic Explanation */}
                <div className="space-y-1.5">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    {report.detected_condition}
                  </h2>
                  <p className="text-sm font-bold font-arabic text-primary-text" dir="rtl">
                    {report.arabic_title}
                  </p>
                </div>

                <p
                  className="clinical-subcard rounded-2xl p-4 text-xs sm:text-sm font-arabic leading-relaxed text-foreground/90"
                  dir="rtl"
                >
                  {report.clinical_explanation}
                </p>

                {/* Pharmacy Medications */}
                {safeMedications.length > 0 && (
                  <div className="space-y-3 pt-1 font-arabic" dir="rtl">
                    <h3 className="text-xs font-bold text-primary-text flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 shrink-0" />
                      <span>الأدوية والمراهم المقترحة من الصيدلية (Pharmacy Medications &amp; Trade Names)</span>
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5">
                      {safeMedications.map((med, i) => (
                        <div
                          key={i}
                          className="clinical-subcard rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="text-xs font-bold text-foreground">{med.trade_name}</div>
                            <div className="text-[11px] text-muted-foreground leading-relaxed">{med.usage}</div>
                          </div>
                          <Badge variant="teal" dir="ltr" className="font-mono shrink-0 self-start sm:self-center">
                            {med.active}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Targeted Spot Summary */}
                <div
                  dir="rtl"
                  className="font-arabic rounded-2xl border border-primary/30 bg-accent/60 p-4 space-y-1.5"
                >
                  <div className="text-xs font-bold text-accent-foreground flex items-center gap-1.5">
                    <Pill className="w-4 h-4 shrink-0" />
                    <span>ملخص التدخل الموضعي السريع (Targeted Spot Summary)</span>
                  </div>
                  <p className="text-xs leading-relaxed font-medium text-foreground">
                    {safeSpotTreatment}
                  </p>
                </div>

                {/* Active Scientific Compounds */}
                <div className="space-y-2">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Active Scientific Compounds
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {safeIngredients.map((ing, idx) => (
                      <Badge key={idx} variant="outline" className="px-3 py-1.5 text-xs font-semibold text-foreground">
                        <Check className="w-3.5 h-3.5 text-primary-text" />
                        <span>{ing}</span>
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* AM & PM Stepped Vertical Timelines */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 font-arabic" dir="rtl">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2 text-[#92400E] dark:text-amber-300">
                    <Sun className="w-4 h-4 shrink-0" />
                    <span>الروتين الصباحي (AM Routine)</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="relative space-y-3 before:absolute before:top-3 before:bottom-3 before:start-3.5 before:w-px before:bg-border">
                    {safeAmRoutine.map((step, i) => (
                      <li key={i} className="relative flex items-start gap-3">
                        <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-300 bg-[#FFFBEB] text-[11px] font-mono tabular-nums font-bold text-[#92400E] dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
                          {i + 1}
                        </span>
                        <div className="clinical-subcard flex-1 rounded-xl p-3 text-xs leading-relaxed text-foreground">
                          {step}
                        </div>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2 text-primary-text">
                    <Moon className="w-4 h-4 shrink-0" />
                    <span>الروتين المسائي (PM Routine)</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="relative space-y-3 before:absolute before:top-3 before:bottom-3 before:start-3.5 before:w-px before:bg-border">
                    {safePmRoutine.map((step, i) => (
                      <li key={i} className="relative flex items-start gap-3">
                        <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/35 bg-accent text-[11px] font-mono tabular-nums font-bold text-accent-foreground">
                          {i + 1}
                        </span>
                        <div className="clinical-subcard flex-1 rounded-xl p-3 text-xs leading-relaxed text-foreground">
                          {step}
                        </div>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            </div>

            {/* Clinical Avoid List Warnings */}
            <Card dir="rtl" className="font-arabic">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs sm:text-sm flex items-center gap-2 text-[#BE123C] dark:text-rose-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>تحذيرات هامة يجب تجنبها خلال فترة العلاج</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {report.avoid_list.map((warn, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-[#9F1239] dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-200"
                    >
                      <X className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#BE123C] dark:text-rose-400" />
                      <span className="leading-relaxed">{warn}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
