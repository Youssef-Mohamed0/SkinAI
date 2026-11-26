import React, { useState } from 'react';
import { 
  ShieldCheck, ShieldAlert, ArrowLeft, Activity, Scan, 
  Layers, Sliders, MapPin, User, CheckCircle2, FileDown, AlertTriangle 
} from 'lucide-react';
import { AnalysisResultData } from '../services/api';
import { escapeHtml, safeImageSrc } from '../utils/html';

interface ResultsPageProps {
  onBack: () => void;
  resultData: AnalysisResultData | null;
  originalImageUrl: string | null;
}

export default function ResultsPage({ onBack, resultData, originalImageUrl }: ResultsPageProps) {
  const [viewMode, setViewMode] = useState<'blend' | 'original' | 'side-by-side'>('blend');
  const [heatmapOpacity, setHeatmapOpacity] = useState<number>(85);

  if (!resultData || !resultData.analysis) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center space-y-4">
        <p className="text-slate-400 text-sm">No active scan loaded in the HUD. Please run a scan or select one from the archive.</p>
        <button onClick={onBack} className="glow-btn text-slate-950 px-6 py-2.5 rounded-full font-black text-xs cursor-pointer">
          Start New Scan
        </button>
      </div>
    );
  }

  const { authenticity, classification, gradcam_overlay_base64, original_image_base64 } = resultData.analysis;
  const isMalignant = classification.prediction === 'Malignant';
  const isUncertain = Boolean(classification.is_uncertain);
  const qualityIssues = authenticity.quality_checks?.issues || [];
  const baseOriginalImg = original_image_base64 || originalImageUrl || gradcam_overlay_base64 || '';
  const gradcamImg = gradcam_overlay_base64 || baseOriginalImg;
  const reportDate = resultData.timestamp || new Date().toLocaleString();
  const reportId = resultData.record_id ? `SKN-${String(resultData.record_id).padStart(4, '0')}` : `SKN-${Math.floor(1000 + Math.random() * 9000)}`;

  // دالة توليد وتصدير التقرير الطبي الرسمي PDF
  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank', 'width=950,height=1100');
    if (!printWindow) {
      alert('Please allow pop-ups in your browser to export the PDF report.');
      return;
    }

    const riskColor = isMalignant ? '#E11D48' : isUncertain ? '#D97706' : '#059669';
    const riskBg = isMalignant ? '#FFE4E6' : isUncertain ? '#FEF3C7' : '#D1FAE5';
    const riskText = classification.risk_level || (isMalignant ? 'HIGH RISK' : 'LOW RISK');
    const noteText = classification.clinical_note || (
      isMalignant
        ? 'High-priority atypical features detected. Clinical dermatologist evaluation and dermoscopy advised.'
        : 'Morphology aligns with typical benign parameters. Continue periodic self-monitoring.'
    );

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>SkinAI_Clinical_Report_${escapeHtml(reportId)}</title>
        <style>
          @page { size: A4; margin: 14mm; }
          * { box-sizing: border-box; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
          body { margin: 0; padding: 0; color: #0F172A; background: #FFFFFF; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #0891B2; padding-bottom: 14px; margin-bottom: 20px; }
          .brand { display: flex; align-items: center; gap: 10px; }
          .brand-badge { background: #0891B2; color: white; font-weight: 900; padding: 8px 12px; border-radius: 8px; font-size: 18px; letter-spacing: 1px; }
          .brand-title h1 { margin: 0; font-size: 20px; color: #0F172A; font-weight: 800; }
          .brand-title p { margin: 2px 0 0; font-size: 11px; color: #64748B; text-transform: uppercase; letter-spacing: 0.5px; }
          .report-meta { text-align: right; font-size: 12px; color: #334155; }
          .report-meta strong { color: #0F172A; }

          .section-title { font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #0891B2; margin: 18px 0 8px; border-bottom: 1px solid #E2E8F0; padding-bottom: 4px; }
          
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
          <strong>Clinical Note:</strong> ${escapeHtml(noteText)}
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
            <img src="${escapeHtml(safeImageSrc(baseOriginalImg))}" alt="Original Lesion" />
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
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-cyan-400 medvolve-card px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> New Scan
        </button>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {resultData.patient_tag && (
            <span className="medvolve-card px-3 py-2 rounded-xl text-slate-300 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-cyan-400" /> {resultData.patient_tag}
            </span>
          )}
          {resultData.body_site && (
            <span className="medvolve-card px-3 py-2 rounded-xl text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-teal-400" /> {resultData.body_site}
            </span>
          )}
          <span className="medvolve-card px-3 py-2 rounded-xl text-slate-400 font-mono">
            File: {resultData.filename}
          </span>

          {/* زرار تصدير التقرير الطبي الرسمي PDF */}
          <button
            onClick={handleExportPDF}
            className="glow-btn text-slate-950 font-black px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 cursor-pointer"
          >
            <FileDown className="w-4 h-4" /> Export Clinical PDF Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT COLUMN: Interactive Grad-CAM Visual Workbench */}
        <div className="lg:col-span-6 space-y-4">
          <div className="medvolve-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" /> Grad-CAM Explainability HUD
              </h3>

              {/* Mode Switcher */}
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-semibold">
                <button
                  onClick={() => setViewMode('blend')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${viewMode === 'blend' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'}`}
                >
                  Overlay
                </button>
                <button
                  onClick={() => setViewMode('original')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${viewMode === 'original' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'}`}
                >
                  Original
                </button>
                <button
                  onClick={() => setViewMode('side-by-side')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${viewMode === 'side-by-side' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'}`}
                >
                  Split View
                </button>
              </div>
            </div>

            {/* Image Display Container */}
            {viewMode === 'side-by-side' ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Original Input</span>
                  <div className="aspect-square rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
                    <img src={baseOriginalImg} alt="Original" className="w-full h-full object-cover" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase text-cyan-400">Grad-CAM Activation</span>
                  <div className="aspect-square rounded-2xl overflow-hidden border border-cyan-500/40 bg-slate-950">
                    <img src={gradcamImg} alt="GradCAM" className="w-full h-full object-cover" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative aspect-square rounded-2xl overflow-hidden border border-cyan-500/30 bg-slate-950">
                <img src={baseOriginalImg} alt="Original Base" className="w-full h-full object-cover" />
                {viewMode === 'blend' && (
                  <img 
                    src={gradcamImg} 
                    alt="GradCAM Overlay" 
                    style={{ opacity: heatmapOpacity / 100 }}
                    className="absolute inset-0 w-full h-full object-cover transition-opacity duration-150" 
                  />
                )}
              </div>
            )}

            {/* Interactive Opacity Slider */}
            {viewMode === 'blend' && (
              <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-cyan-400" /> Heatmap Layer Opacity
                  </span>
                  <span className="font-mono text-cyan-400 font-bold">{heatmapOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={heatmapOpacity}
                  onChange={(e) => setHeatmapOpacity(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            )}

            <p className="text-[11px] text-slate-400 leading-relaxed">
              * Warm zones (Red/Yellow) indicate high neural gradient activation driving the model's diagnostic decision.
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: Diagnostic Telemetry Cards */}
        <div className="lg:col-span-6 space-y-5">
          {/* 1. Primary Classification Card */}
          <div className="medvolve-card rounded-3xl p-6 space-y-5">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-400">
                <Activity className="w-4 h-4" /> Neural Risk Classification
              </div>
              <span className={`text-[11px] font-black px-3 py-1 rounded-full border ${
                isMalignant 
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-400' 
                  : isUncertain
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
              }`}>
                {classification.risk_level || (isMalignant ? 'HIGH RISK' : 'LOW RISK')}
              </span>
            </div>

            {isUncertain && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/35 text-amber-300 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Borderline prediction near calibrated threshold ({classification.calibrated_threshold ?? 45.4}%). Clinical review is strongly advised.
                </span>
              </div>
            )}

            <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800/90 flex justify-between items-center">
              <div>
                <p className="text-[11px] text-slate-400 uppercase font-semibold">Primary Prediction</p>
                <p className={`text-2xl sm:text-3xl font-black mt-0.5 ${isMalignant ? 'text-rose-400' : isUncertain ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {classification.prediction}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-slate-400 uppercase font-semibold">Decision Confidence</p>
                <p className="text-2xl sm:text-3xl font-black text-white mt-0.5">{classification.confidence_percent}%</p>
              </div>
            </div>

            {/* Probability Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-emerald-400">Benign: {(100 - classification.malignant_probability).toFixed(1)}%</span>
                <span className="text-rose-400">Malignant Risk: {classification.malignant_probability}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-900 overflow-hidden p-0.5 border border-slate-800">
                <div 
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-all duration-500"
                  style={{ width: `${Math.max(5, classification.malignant_probability)}%` }}
                />
              </div>
            </div>

            <div className="pt-2 flex items-start gap-2.5 text-xs text-slate-300 bg-slate-950/50 p-3.5 rounded-xl border border-slate-800/60" dir={classification.clinical_note ? 'rtl' : 'ltr'}>
              {isMalignant ? (
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              ) : isUncertain ? (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <span>
                {classification.clinical_note || (
                  isMalignant 
                    ? 'High-priority morphological features detected. Immediate clinical dermatological biopsy/examination is strongly advised.' 
                    : 'Lesion morphology aligns with benign patterns. Continue periodic self-monitoring via longitudinal archive.'
                )}
              </span>
            </div>
          </div>

          {/* 2. Image Quality Gate Card */}
          <div className="medvolve-card rounded-3xl p-6 space-y-3">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-400">
                <Scan className="w-4 h-4" /> OpenCV Image Quality Gate
              </div>
              <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${
                authenticity.is_authentic 
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              }`}>
                {authenticity.status_label}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-1">
              <p className="text-2xl font-black text-white">{authenticity.score}%</p>
              <p className="text-xs text-slate-400">
                {authenticity.quality_checks?.resolution ? `Resolution: ${authenticity.quality_checks.resolution} • ` : ''}
                Optical Capture Integrity Score
              </p>
            </div>
            {qualityIssues.length > 0 && (
              <ul className="mt-2 space-y-1.5 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-300" dir="rtl">
                {qualityIssues.map((issue, idx) => (
                  <li key={idx}>• {issue}</li>
                ))}
              </ul>
            )}
          </div>

          {/* 3. ABCDE Clinical Correlation Guide */}
          <div className="medvolve-card rounded-3xl p-6 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-cyan-400" /> ABCDE Clinical Inspection Reference
            </h4>
            <div className="grid grid-cols-5 gap-2 pt-1 text-center">
              {[
                { letter: 'A', label: 'Asymmetry' },
                { letter: 'B', label: 'Border' },
                { letter: 'C', label: 'Color' },
                { letter: 'D', label: 'Diameter' },
                { letter: 'E', label: 'Evolving' },
              ].map((item) => (
                <div key={item.letter} className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-2.5">
                  <div className="text-base font-black text-cyan-400">{item.letter}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
