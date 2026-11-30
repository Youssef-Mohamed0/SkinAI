import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Microscope,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { fetchModelsInfo, ModelsInfoResponse } from '@/services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const toPctNumber = (v?: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Number((v * 100).toFixed(1)) : null;

const formatCi = (ci: unknown): string | null => {
  if (!ci) return null;
  if (Array.isArray(ci) && ci.length >= 2) {
    const lo = toPctNumber(ci[0]);
    const hi = toPctNumber(ci[1]);
    if (lo !== null && hi !== null) return `${lo}% – ${hi}%`;
  }
  if (typeof ci === 'object' && ci !== null) {
    const obj = ci as Record<string, unknown>;
    const lo = toPctNumber(obj.low ?? obj.lower);
    const hi = toPctNumber(obj.high ?? obj.upper);
    if (lo !== null && hi !== null) return `${lo}% – ${hi}%`;
  }
  if (typeof ci === 'string' && ci.trim()) return ci.trim();
  return null;
};

function MetricTile({
  label,
  value,
  accentClass = 'text-foreground',
  subtitle,
}: {
  label: string;
  value: number | null;
  accentClass?: string;
  subtitle?: string | null;
}) {
  return (
    <div className="clinical-subcard rounded-2xl p-3 text-center space-y-1">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className={`text-xl sm:text-2xl font-bold font-mono tabular-nums ${accentClass}`}>
        {value !== null ? `${value.toFixed(1)}%` : 'N/A'}
      </div>
      {subtitle && (
        <div className="text-[10px] font-mono tabular-nums text-muted-foreground whitespace-nowrap">
          {subtitle}
        </div>
      )}
    </div>
  );
}

export default function ModelCardPage() {
  const [data, setData] = useState<ModelsInfoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadModels = () => {
    setLoading(true);
    setError(null);
    fetchModelsInfo()
      .then(setData)
      .catch((e: unknown) => {
        const msg = e instanceof Error ? e.message : 'Could not load model metrics';
        setError(msg);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadModels();
  }, []);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 sm:px-6 md:py-10 space-y-6">
        <div className="space-y-2.5 max-w-xl">
          <div className="h-6 w-56 rounded-full bg-muted animate-pulse" />
          <div className="h-8 w-80 rounded-xl bg-muted animate-pulse" />
          <div className="h-4 w-full rounded-lg bg-muted animate-pulse" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <div className="h-12 w-full rounded-xl bg-muted animate-pulse" />
            <div className="grid grid-cols-3 gap-3">
              <div className="h-20 rounded-2xl bg-muted animate-pulse" />
              <div className="h-20 rounded-2xl bg-muted animate-pulse" />
              <div className="h-20 rounded-2xl bg-muted animate-pulse" />
            </div>
            <div className="h-28 rounded-2xl bg-muted animate-pulse" />
          </Card>
          <Card className="p-6 space-y-4">
            <div className="h-12 w-full rounded-xl bg-muted animate-pulse" />
            <div className="grid grid-cols-3 gap-3">
              <div className="h-20 rounded-2xl bg-muted animate-pulse" />
              <div className="h-20 rounded-2xl bg-muted animate-pulse" />
              <div className="h-20 rounded-2xl bg-muted animate-pulse" />
            </div>
            <div className="h-28 rounded-2xl bg-muted animate-pulse" />
          </Card>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 sm:px-6">
        <Card className="p-6 border-rose-200 dark:border-rose-500/35 space-y-4">
          <div className="flex items-start gap-3 text-[#BE123C] dark:text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold">Model Telemetry Unavailable</h2>
              <p className="text-xs text-muted-foreground">
                {error || 'Unable to load calibration metrics from the inference backend.'}
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={loadModels} className="min-h-[44px]">
            <RefreshCw className="w-4 h-4" />
            <span>Retry Connection</span>
          </Button>
        </Card>
      </div>
    );
  }

  const oncTest = data.oncology.metrics?.test || {};
  const oncData = data.oncology.metrics?.data || {};
  const oncSources = data.oncology.metrics?.per_source || {};
  const oncCi = data.oncology.metrics?.test_95ci || {};
  const scTest = data.skincare.metrics?.test || {};
  const scCfg = data.skincare.config || {};

  const oncAuc = toPctNumber(oncTest.auc);
  const oncSens = toPctNumber(oncTest.sensitivity);
  const oncSpec = toPctNumber(oncTest.specificity);
  const oncAucCi = formatCi(oncCi.auc ?? oncTest.auc_ci ?? oncTest.ci_95);
  const oncThreshold = toPctNumber(data.oncology.config?.threshold);
  const oncTemp = Number(data.oncology.config?.temperature || 1).toFixed(3);

  const hamAuc = toPctNumber(oncSources.HAM10000?.auc);
  const padAuc = toPctNumber(oncSources['PAD-UFES-20']?.auc);

  const scAcc = toPctNumber(scTest.accuracy);
  const scAccAccepted = toPctNumber(scTest.accuracy_on_accepted);
  const scF1 = toPctNumber(scTest.macro_f1);
  const scCoverage = toPctNumber(scTest.coverage);
  const scAbstain = toPctNumber(scCfg.abstain_threshold);
  const scTemp = Number(scCfg.temperature || 1).toFixed(3);
  const scClasses: string[] = Array.isArray(scCfg.class_names) ? scCfg.class_names : [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:px-6 md:py-10 space-y-6">
      <header className="space-y-2.5">
        <Badge variant="teal">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Clinical AI Transparency &amp; Calibration Card</span>
        </Badge>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground text-balance">
          SkinAI Model Card &amp; Evaluation Metrics
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-[66ch] leading-relaxed">
          Live validation and temperature-scaling calibration loaded directly from{' '}
          <code dir="ltr" className="font-mono text-xs px-1.5 py-0.5 rounded bg-muted text-foreground">
            oncology_metrics.json
          </code>{' '}
          and{' '}
          <code dir="ltr" className="font-mono text-xs px-1.5 py-0.5 rounded bg-muted text-foreground">
            skincare_metrics.json
          </code>
          .
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-accent text-accent-foreground border border-border shrink-0">
                  <Microscope className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <CardTitle>Oncology Lesion Classifier</CardTitle>
                  <CardDescription className="font-mono truncate mt-0.5">
                    {data.oncology.model_file || 'Not Loaded'}
                  </CardDescription>
                </div>
              </div>
              <Badge variant={data.oncology.loaded ? 'emerald' : 'rose'}>
                <CheckCircle2 className="w-3 h-3" />
                <span>{data.oncology.loaded ? 'ONLINE' : 'OFFLINE'}</span>
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              <MetricTile
                label="Test AUC"
                value={oncAuc}
                accentClass="text-[#0369A1] dark:text-[#38BDF8]"
                subtitle={oncAucCi ? `CI ${oncAucCi}` : null}
              />
              <MetricTile
                label="Sensitivity"
                value={oncSens}
                accentClass="text-[#047857] dark:text-[#34D399]"
              />
              <MetricTile
                label="Specificity"
                value={oncSpec}
                accentClass="text-foreground"
              />
            </div>

            <div className="clinical-subcard rounded-2xl p-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Decision Threshold
                  </span>
                  <span className="font-mono tabular-nums font-bold text-foreground">
                    {oncThreshold !== null ? `${oncThreshold}%` : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Temperature (T)
                  </span>
                  <span className="font-mono tabular-nums font-bold text-foreground">{oncTemp}</span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-border">
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Dataset Split
                </span>
                <p className="mt-0.5 text-foreground font-medium">
                  <span className="font-mono tabular-nums font-bold">{oncData.n_test || 1744}</span>{' '}
                  held-out test images ({oncData.split || 'Grouped by lesion/patient ID'})
                </p>
              </div>

              {(hamAuc !== null || padAuc !== null) && (
                <div className="pt-2.5 border-t border-border space-y-2">
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Cross-Dataset Source Comparison (AUC)
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="glass-subtle rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                      <span className="font-medium text-muted-foreground">HAM10000</span>
                      <span className="font-mono tabular-nums font-bold text-foreground">
                        {hamAuc !== null ? `${hamAuc}%` : 'N/A'}
                      </span>
                    </div>
                    <div className="glass-subtle rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                      <span className="font-medium text-muted-foreground">PAD-UFES-20</span>
                      <span className="font-mono tabular-nums font-bold text-foreground">
                        {padAuc !== null ? `${padAuc}%` : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-accent text-accent-foreground border border-border shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <CardTitle>SkinCare &amp; Acne Classifier (v4)</CardTitle>
                  <CardDescription className="font-mono truncate mt-0.5">
                    {data.skincare.model_file || 'Not Loaded'}
                  </CardDescription>
                </div>
              </div>
              <Badge variant={data.skincare.loaded ? 'emerald' : 'rose'}>
                <CheckCircle2 className="w-3 h-3" />
                <span>{data.skincare.loaded ? 'ONLINE' : 'OFFLINE'}</span>
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              <MetricTile
                label="Test Acc"
                value={scAcc}
                accentClass="text-[#6D28D9] dark:text-[#A78BFA]"
              />
              <MetricTile
                label="Accepted Acc"
                value={scAccAccepted}
                accentClass="text-[#047857] dark:text-[#34D399]"
              />
              <MetricTile
                label="Macro F1"
                value={scF1}
                accentClass="text-foreground"
              />
            </div>

            <div className="clinical-subcard rounded-2xl p-4 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Coverage
                  </span>
                  <span className="font-mono tabular-nums font-bold text-foreground">
                    {scCoverage !== null ? `${scCoverage}%` : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Abstain Thr
                  </span>
                  <span className="font-mono tabular-nums font-bold text-foreground">
                    {scAbstain !== null ? `${scAbstain}%` : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Temperature
                  </span>
                  <span className="font-mono tabular-nums font-bold text-foreground">{scTemp}</span>
                </div>
              </div>

              {scClasses.length > 0 && (
                <div className="pt-2.5 border-t border-border space-y-2">
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Target Classification Classes ({scClasses.length})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {scClasses.map((cls) => (
                      <Badge key={cls} variant="teal" className="font-mono">
                        {cls}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div
        dir="rtl"
        className="font-arabic rounded-2xl border border-amber-300/80 bg-amber-50/85 p-5 text-[#92400E] backdrop-blur-xl dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#92400E] dark:text-amber-300" />
          <div className="text-xs sm:text-sm leading-relaxed space-y-1">
            <h2 className="font-bold text-[#92400E] dark:text-amber-200">
              تنبيه طبي وقيود الاستخدام (Clinical Limitations)
            </h2>
            <p className="text-[#92400E] dark:text-amber-100/90">
              منصة SkinAI أداة مساعدة تعليمية وبحثية لفرز الحالات الأولي وليست جهازاً طبياً معتمداً أو بديلاً عن طبيب الأمراض الجلدية. تختلف الدقة حسب جودة الإضاءة وزاوية التصوير وتنوع درجات البشرة.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
