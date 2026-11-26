import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Upload, Droplets, Sun, Moon, AlertTriangle, 
  Loader2, Pill, Flame, Eye, RefreshCw, FileDown, Stethoscope, CheckCircle2, BarChart3
} from 'lucide-react';
import { analyzeSkinCareApi, SkinCareReportData, UserProfile } from '../services/api';
import { escapeHtml, safeImageSrc } from '../utils/html';

interface SkinCarePageProps {
  currentUser: UserProfile;
  initialReport?: SkinCareReportData | null;
}

const RETINOID_REGEX = /(adapalene|differin|marpalene|epiduo|acretin|tretinoin|retinol|retinal|retinaldehyde|isotretinoin|tazarotene|trifarotene|retin-a|retinoid|ديفرين|ماربالين|إبيدو|أكريتين|فيتامين A|فيتامين أ|ريتينويد)/i;

export default function SkinCarePage({ currentUser, initialReport = null }: SkinCarePageProps) {
  const [skinType, setSkinType] = useState<string>('Oily');
  const [mainConcern, setMainConcern] = useState<string>('Auto-Detect');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [reportData, setReportData] = useState<SkinCareReportData | null>(initialReport);
  const [showAnnotated, setShowAnnotated] = useState<boolean>(true);
  const [isPregnantOrNursing, setIsPregnantOrNursing] = useState<boolean>(
    Boolean(initialReport?.skincare_report?.pregnant_or_nursing)
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const isRetinoidItem = (text: string) => RETINOID_REGEX.test(text);

  useEffect(() => {
    if (initialReport) {
      setReportData(initialReport);
      setIsPregnantOrNursing(Boolean(initialReport.skincare_report?.pregnant_or_nursing));
    }
  }, [initialReport]);

  const skinTypes = [
    { id: 'Oily', label: 'Oily (بشرة دهنية)', desc: 'Shiny T-zone, enlarged pores, prone to pustules' },
    { id: 'Combination', label: 'Combination (مختلطة)', desc: 'Oily forehead/nose, normal or dry cheeks' },
    { id: 'Dry', label: 'Dry (بشرة جافة)', desc: 'Tight feel, flaky patches, needs rich moisture' },
    { id: 'Sensitive', label: 'Sensitive (حساسة)', desc: 'Easily irritated, redness-prone, reactive' },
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setReportData(null);
      setError(null);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);

    try {
      const res = await analyzeSkinCareApi(
        selectedFile,
        skinType,
        mainConcern,
        currentUser.id,
        isPregnantOrNursing
      );
      setReportData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to analyze skin care image.');
    } finally {
      setLoading(false);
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
    ? (activePregnantSafe && isRetinoidItem(report.targeted_spot_treatment)
        ? 'كريم Azelaic Acid 20% (Skinoren / Azaderm) أو Niacinamide 5% — بديل آمن أثناء الحمل والرضاعة.'
        : report.targeted_spot_treatment)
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

  // دالة تصدير الروشتة والروتين الصباحي والمسائي كملف PDF
  const handleExportRoutinePDF = () => {
    if (!report || !reportData) return;
    const printWin = window.open('', '_blank', 'width=950,height=1100');
    if (!printWin) {
      alert('Please allow pop-ups in your browser to export the PDF prescription.');
      return;
    }

    const reportId = reportData.record_id ? `DERM-${String(reportData.record_id).padStart(4, '0')}` : `DERM-${Math.floor(1000 + Math.random() * 9000)}`;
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
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #0D9488; padding-bottom: 12px; margin-bottom: 16px; }
          .brand { display: flex; align-items: center; gap: 10px; }
          .badge { background: #0D9488; color: white; font-weight: 900; padding: 8px 12px; border-radius: 8px; font-size: 16px; }
          .brand h1 { margin: 0; font-size: 19px; color: #0F172A; }
          .brand p { margin: 2px 0 0; font-size: 11px; color: #64748B; }
          .meta { text-align: right; font-size: 11px; color: #334155; }
          .sec-title { font-size: 12px; font-weight: 800; text-transform: uppercase; color: #0D9488; margin: 14px 0 6px; border-bottom: 1px solid #E2E8F0; padding-bottom: 3px; }
          .info-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 10px; font-size: 11px; }
          .info-grid span { display: block; font-size: 9px; color: #64748B; text-transform: uppercase; font-weight: 700; }
          .info-grid strong { display: block; font-size: 12px; color: #0F172A; margin-top: 2px; }
          .preg-banner { background: #FEF3C7; border: 1.5px solid #D97706; color: #92400E; padding: 8px 12px; border-radius: 8px; font-size: 11px; font-weight: 700; margin-top: 10px; direction: rtl; }
          .diag-box { background: #F0FDFA; border: 2px solid #0D9488; border-radius: 10px; padding: 12px 16px; margin-top: 10px; display: flex; justify-content: space-between; align-items: center; }
          .diag-box h2 { margin: 0; font-size: 18px; color: #0F766E; }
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
          .r-card h4 { margin: 0 0 6px; font-size: 12px; color: #0F766E; }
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
            <span style="font-size:10px;color:#0F766E;font-weight:800;">AI CONFIDENCE</span>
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
                <td><strong style="color:#0F766E;">${escapeHtml(m.trade_name)}</strong></td>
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

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-teal-400 mb-1">
            <Sparkles className="w-3.5 h-3.5" /> AI Dermatology & Regimen Builder • Saved to Account {currentUser.user_code}
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white">
            AI Skin Care & Acne Advisor
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Detect pimples, whiteheads, dark spots (PIH), and redness, and get pharmacy trade-name medications & routines saved to your history.
          </p>
        </div>

        {report && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleExportRoutinePDF}
              className="glow-btn text-slate-950 font-black px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 cursor-pointer"
            >
              <FileDown className="w-4 h-4" /> Export Skin Care Routine PDF
            </button>
            <button
              onClick={() => { setReportData(null); setSelectedFile(null); setPreviewUrl(null); }}
              className="medvolve-card px-4 py-2.5 rounded-xl text-xs font-bold text-cyan-400 flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" /> New Skin Care Scan
            </button>
          </div>
        )}
      </div>

      {!report ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Skin Type & Concern Selection */}
          <div className="lg:col-span-6 space-y-6">
            <div className="medvolve-card p-6 rounded-3xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Droplets className="w-4 h-4 text-cyan-400" /> 1. Select Your Skin Type (نوع بشرتك)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {skinTypes.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSkinType(st.id)}
                    className={`p-4 rounded-2xl text-left border transition-all cursor-pointer ${
                      skinType === st.id
                        ? 'bg-cyan-500/15 border-cyan-400 text-white shadow-lg shadow-cyan-500/10'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-black text-cyan-300">{st.label}</div>
                    <div className="text-[10px] text-slate-400 mt-1 leading-relaxed">{st.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="medvolve-card p-6 rounded-3xl space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-teal-400" /> 2. Primary Focus (أو اتركه Auto-Detect للموديل)
              </h3>
              <select
                value={mainConcern}
                onChange={(e) => setMainConcern(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-400 rounded-xl px-4 py-3 text-xs text-white focus:outline-none"
              >
                {concerns.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <label
              className="medvolve-card p-4 rounded-2xl flex items-center justify-between gap-3 cursor-pointer border border-amber-500/25"
              dir="rtl"
            >
              <div>
                <div className="text-xs font-bold text-amber-300">حالة الحمل أو الرضاعة (فحص سلامة الريتينويد)</div>
                <div className="text-[10px] text-slate-400">
                  فعّل الخيار ده لحجب مشتقات فيتامين A (Differin / Acretin / Epiduo) من الروشتة والروتين وملف الـ PDF
                </div>
              </div>
              <input
                type="checkbox"
                checked={isPregnantOrNursing}
                onChange={(e) => setIsPregnantOrNursing(e.target.checked)}
                className="w-4 h-4 accent-amber-400"
              />
            </label>
          </div>

          {/* Right: Photo Upload */}
          <div className="lg:col-span-6">
            <div className="medvolve-card p-8 rounded-3xl text-center space-y-6 h-full flex flex-col justify-center">
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                  {error}
                </div>
              )}

              {!previewUrl ? (
                <label className="border-2 border-dashed border-cyan-500/30 hover:border-cyan-400 bg-slate-950/50 rounded-2xl p-12 flex flex-col items-center justify-center cursor-pointer transition-all group">
                  <div className="p-4 bg-teal-500/10 border border-teal-500/20 rounded-2xl text-teal-400 group-hover:scale-110 transition-transform mb-4">
                    <Upload className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-bold text-white">Upload Smartphone Photo of Acne / Blemish / Spot</p>
                  <p className="text-xs text-slate-400 mt-1">Automatically archived in your Skin Care Database for progress tracking</p>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              ) : (
                <div className="space-y-5">
                  <div className="relative max-w-xs mx-auto aspect-square rounded-2xl border border-cyan-500/30 overflow-hidden bg-slate-950">
                    <img src={previewUrl} alt="Skin Preview" className="w-full h-full object-cover" />
                    <button
                      onClick={() => { setSelectedFile(null); setPreviewUrl(null); }}
                      className="absolute top-2.5 right-2.5 bg-slate-950/90 text-xs text-slate-200 px-3 py-1 rounded-lg border border-slate-700 cursor-pointer"
                    >
                      Change
                    </button>
                  </div>

                  <button
                    onClick={handleAnalyze}
                    disabled={loading}
                    className="glow-btn text-slate-950 font-black px-8 py-3.5 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Analyzing Biomarkers & Saving to DB...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" /> Analyze Blemish & Generate Prescription
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Visual Biomarker Map, Indices & Class Probabilities */}
          <div className="lg:col-span-5 space-y-6">
            <div className="medvolve-card p-5 rounded-3xl space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-black uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                  <Eye className="w-4 h-4" /> AI Blemish & Redness Detection Map
                </h3>
                <button
                  onClick={() => setShowAnnotated(!showAnnotated)}
                  className="text-[11px] font-bold px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-cyan-300 cursor-pointer"
                >
                  {showAnnotated ? 'Show Original' : 'Show AI Target Map'}
                </button>
              </div>

              <div className="aspect-square rounded-2xl overflow-hidden border border-cyan-500/30 bg-slate-950">
                <img
                  src={showAnnotated ? report.annotated_map_base64 : report.original_image_base64}
                  alt="Analyzed Skin"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-3 pt-2">
                {[
                  { label: 'Erythema / Redness (الالتهاب والاحمرار)', val: report.biomarkers.erythema_redness_index, color: 'from-amber-400 to-rose-500' },
                  { label: 'PIH Dark Spots (التصبغات والآثار البنية)', val: report.biomarkers.pigmentation_pih_index, color: 'from-cyan-400 to-blue-500' },
                  { label: 'Sebum / Shine (الافرازات الدهنية)', val: report.biomarkers.sebum_oiliness_index, color: 'from-teal-400 to-emerald-500' },
                  { label: 'Texture / Roughness (ملمس المسام والقشور)', val: report.biomarkers.texture_roughness_index, color: 'from-purple-400 to-indigo-500' },
                ].map((b, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-slate-300">{b.label}</span>
                      <span className="text-cyan-400 font-mono">{b.val}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                      <div className={`h-full rounded-full bg-gradient-to-r ${b.color}`} style={{ width: `${b.val}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {sortedProbabilities.length > 0 && (
                <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <BarChart3 className="w-3.5 h-3.5 text-teal-400" /> 6-Class Model Probabilities
                    </span>
                    <span className="font-mono text-[10px] text-teal-400">
                      Abstain Thr: {report.abstain_threshold_percent ?? 63}%
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {sortedProbabilities.map(([clsName, prob]) => (
                      <div key={clsName} className="space-y-1">
                        <div className="flex justify-between text-[10px] font-mono">
                          <span className="text-slate-300">{clsName}</span>
                          <span className="text-teal-300 font-bold">{prob}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-teal-400 to-cyan-400"
                            style={{ width: `${Math.min(100, Math.max(2, prob))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Diagnosis, Pharmacy Medications, Active Ingredients & AM/PM Routine */}
          <div className="lg:col-span-7 space-y-6">
            <div className="medvolve-card p-6 rounded-3xl space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <span className="text-[11px] font-mono uppercase px-3 py-1 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30 font-bold">
                  Skin Type: {report.skin_type_analyzed} • Confidence: {report.confidence_percent}%
                </span>
                <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Saved to Your Progress DB
                </span>
              </div>

              {report.abstained && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/35 text-amber-300 text-xs font-bold" dir="rtl">
                  ⚠️ {report.predicted_class === 'quality_rejected'
                    ? 'الصورة لم تجتز بوابة الجودة البصرية (إضاءة أو دقة أو تشويش غير مناسب) — يُرجى إعادة التصوير بوضوح.'
                    : `الثقة أقل من الحد الآمن (${report.abstain_threshold_percent}%) — امتنع الموديل عن التخمين. يُرجى إعادة التصوير بإضاءة طبيعية واضحة.`}
                </div>
              )}
              {qualityIssues.length > 0 && (
                <ul className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs space-y-1" dir="rtl">
                  {qualityIssues.map((iss, idx) => (
                    <li key={idx}>• {iss}</li>
                  ))}
                </ul>
              )}
              {report.out_of_scope && (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/35 text-rose-300 text-xs font-bold" dir="rtl">
                  🚫 الصورة خارج نطاق العناية بالحبوب (Out of Scope) — يُنصح بمراجعة طبيب جلدية مباشرة.
                </div>
              )}
              {report.predicted_class === 'clear_skin' && !report.abstained && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 text-emerald-300 text-xs font-bold" dir="rtl">
                  ✅ البشرة تبدو صافية وصحية — الروتين المقترح وقائي فقط بدون أدوية حبوب.
                </div>
              )}
              {activePregnantSafe && (
                <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs" dir="rtl">
                  🤰 <strong>وضع أمان الحمل والرضاعة مفعّل:</strong> تم استبعاد جميع مشتقات فيتامين A والريتينويدات من الأدوية والروتين والـ PDF واستبدالها ببدائل آمنة؛ يُفضّل استشارة الطبيب قبل أي علاج موضعي.
                </div>
              )}

              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white">{report.detected_condition}</h2>
                <p className="text-sm font-bold text-cyan-400 mt-1" dir="rtl">{report.arabic_title}</p>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/70 p-4 rounded-2xl border border-slate-800" dir="rtl">
                {report.clinical_explanation}
              </p>

              {/* قسم الأدوية والمراهم المقترحة من الصيدلية (Pharmacy Trade Names) */}
              {safeMedications.length > 0 && (
                <div className="space-y-3 pt-2" dir="rtl">
                  <h3 className="text-xs font-black text-teal-400 flex items-center gap-2">
                    <Stethoscope className="w-4 h-4" /> الأدوية والمراهم المقترحة من الصيدلية (Pharmacy Medications & Trade Names):
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {safeMedications.map((med, i) => (
                      <div key={i} className="p-3.5 rounded-2xl bg-slate-950/85 border border-teal-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-black text-white">{med.trade_name}</div>
                          <div className="text-[11px] text-slate-300 mt-0.5">{med.usage}</div>
                        </div>
                        <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg bg-teal-500/15 text-teal-300 border border-teal-500/30 shrink-0 self-start sm:self-center" dir="ltr">
                          {med.active}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-500/15 to-cyan-500/10 border border-cyan-400/30 space-y-1.5" dir="rtl">
                <div className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
                  <Pill className="w-4 h-4" /> ملخص التدخل الموضعي السريع (Targeted Spot Summary):
                </div>
                <p className="text-xs text-white leading-relaxed font-medium">
                  {safeSpotTreatment}
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Active Scientific Compounds (المواد الفعالة العلمية):
                </span>
                <div className="flex flex-wrap gap-2">
                  {safeIngredients.map((ing, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1.5 rounded-xl bg-slate-950 border border-cyan-500/30 text-xs font-bold text-cyan-300"
                    >
                      ✓ {ing}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* AM & PM Routine */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5" dir="rtl">
              <div className="medvolve-card p-5 rounded-3xl space-y-3">
                <h3 className="text-sm font-black text-amber-400 flex items-center gap-2">
                  <Sun className="w-4 h-4" /> الروتين الصباحي (AM Routine)
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-200">
                  {safeAmRoutine.map((step, i) => (
                    <li key={i} className="flex items-start gap-2 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
                      <span className="font-black text-amber-400">{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="medvolve-card p-5 rounded-3xl space-y-3">
                <h3 className="text-sm font-black text-cyan-400 flex items-center gap-2">
                  <Moon className="w-4 h-4" /> الروتين المسائي (PM Routine)
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-200">
                  {safePmRoutine.map((step, i) => (
                    <li key={i} className="flex items-start gap-2 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
                      <span className="font-black text-cyan-400">{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="medvolve-card p-5 rounded-3xl space-y-2.5" dir="rtl">
              <h4 className="text-xs font-black text-rose-400 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> تحذيرات هامة يجب تجنبها خلال فترة العلاج:
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                {report.avoid_list.map((warn, i) => (
                  <div key={i} className="flex items-center gap-1.5 bg-slate-950/50 p-2 rounded-xl border border-rose-500/20">
                    <span className="text-rose-400 font-bold">✕</span>
                    <span>{warn}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
