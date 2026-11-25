import React, { useEffect, useState } from 'react';
import { ShieldCheck, Microscope, Sparkles, AlertTriangle, Loader2, CheckCircle2 } from 'lucide-react';
import { fetchModelsInfo, ModelsInfoResponse } from '../services/api';

const pct = (v?: number) => (typeof v === 'number' ? `${(v * 100).toFixed(1)}%` : 'N/A');

export default function ModelCardPage() {
  const [data, setData] = useState<ModelsInfoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchModelsInfo()
      .then(setData)
      .catch((e) => setError(e.message || 'Could not load model metrics'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-20 flex items-center justify-center gap-3 text-cyan-400 text-sm">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading Live AI Model Card...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 text-center text-rose-400 text-sm">
        {error || 'Model telemetry unavailable.'}
      </div>
    );
  }

  const oncTest = data.oncology.metrics?.test || {};
  const oncData = data.oncology.metrics?.data || {};
  const oncSources = data.oncology.metrics?.per_source || {};
  const scTest = data.skincare.metrics?.test || {};
  const scCfg = data.skincare.config || {};

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8 animate-portal-view">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold">
          <ShieldCheck className="w-3.5 h-3.5" /> Live Clinical AI Transparency & Calibration Card
        </div>
        <h1 className="text-3xl font-black text-white">SkinAI Model Card & Evaluation Metrics</h1>
        <p className="text-xs text-slate-400 max-w-2xl">
          Live metrics loaded directly from backend calibration files (<code className="text-cyan-300">oncology_metrics.json</code> &amp; <code className="text-teal-300">skincare_metrics.json</code>).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Oncology Model Card */}
        <div className="medvolve-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                <Microscope className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white">Oncology Lesion Classifier</h2>
                <p className="text-[11px] text-slate-400 font-mono">{data.oncology.model_file || 'Not Loaded'}</p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> {data.oncology.loaded ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Test AUC</div>
              <div className="text-xl font-black text-cyan-400 mt-1">{pct(oncTest.auc)}</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Sensitivity</div>
              <div className="text-xl font-black text-emerald-400 mt-1">{pct(oncTest.sensitivity)}</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Specificity</div>
              <div className="text-xl font-black text-white mt-1">{pct(oncTest.specificity)}</div>
            </div>
          </div>

          <div className="text-xs text-slate-300 space-y-1.5 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
            <div><strong className="text-white">Calibration:</strong> Threshold = <span className="text-cyan-300 font-mono">{pct(data.oncology.config?.threshold)}</span> • Temperature = <span className="text-cyan-300 font-mono">{Number(data.oncology.config?.temperature || 1).toFixed(3)}</span></div>
            <div><strong className="text-white">Dataset Split:</strong> {oncData.n_test || 1744} held-out test images ({oncData.split || 'Grouped by lesion/patient ID'})</div>
            {oncSources.HAM10000 && (
              <div><strong className="text-white">Per-Source AUC:</strong> HAM10000 {pct(oncSources.HAM10000.auc)} • PAD-UFES-20 {pct(oncSources['PAD-UFES-20']?.auc)}</div>
            )}
          </div>
        </div>

        {/* SkinCare v4 Model Card */}
        <div className="medvolve-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-teal-500/15 text-teal-400 border border-teal-500/30">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white">SkinCare &amp; Acne Classifier (v4)</h2>
                <p className="text-[11px] text-slate-400 font-mono">{data.skincare.model_file || 'Not Loaded'}</p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> {data.skincare.loaded ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Test Acc</div>
              <div className="text-xl font-black text-teal-400 mt-1">{pct(scTest.accuracy)}</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Accepted Acc</div>
              <div className="text-xl font-black text-emerald-400 mt-1">{pct(scTest.accuracy_on_accepted)}</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Macro F1</div>
              <div className="text-xl font-black text-white mt-1">{pct(scTest.macro_f1)}</div>
            </div>
          </div>

          <div className="text-xs text-slate-300 space-y-2 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
            <div><strong className="text-white">Safety Abstain Gate:</strong> Threshold = <span className="text-teal-300 font-mono">{pct(scCfg.abstain_threshold)}</span> • Coverage = <span className="text-teal-300 font-mono">{pct(scTest.coverage)}</span> • T = <span className="text-teal-300 font-mono">{Number(scCfg.temperature || 1).toFixed(3)}</span></div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(scCfg.class_names || []).map((cls: string) => (
                <span key={cls} className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-teal-500/10 border border-teal-500/25 text-teal-300">
                  {cls}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Clinical Disclaimer */}
      <div className="medvolve-card rounded-3xl p-5 border border-amber-500/30 bg-amber-500/5 flex items-start gap-3" dir="rtl">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-amber-300 block mb-1">تنبيه طبي وقيود الاستخدام (Clinical Limitations):</strong>
          منصة SkinAI أداة مساعدة تعليمية وبحثية لفرز الحالات الأولي وليست جهازاً طبياً معتمداً أو بديلاً عن طبيب الأمراض الجلدية. تختلف الدقة حسب جودة الإضاءة وزاوية التصوير وتنوع درجات البشرة.
        </div>
      </div>
    </div>
  );
}