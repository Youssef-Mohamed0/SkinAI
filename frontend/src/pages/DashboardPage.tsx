import { useEffect, useState } from 'react';
import {
  Camera,
  AlertTriangle,
  CheckCircle,
  ShieldAlert,
  Plus,
  ChevronRight,
  Activity,
  RefreshCw,
  Eye,
  MapPin,
  BadgeCheck,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  fetchDashboardStats,
  fetchAnalysisHistory,
  DashboardStats,
  HistoryRecord,
  AnalysisResultData,
  convertRecordToResultData,
  UserProfile,
} from '../services/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { NumberTicker } from '@/components/ui/number-ticker';
import { AnimatedList } from '@/components/ui/animated-list';
import { ClinicalEmptyState } from '@/components/ui/clinical-empty-state';
import { cn } from '@/lib/utils';

interface DashboardPageProps {
  onNavigate: (view: string) => void;
  onSelectRecord?: (result: AnalysisResultData, imageUrl: string) => void;
  currentUser: UserProfile;
}

interface ChartPoint {
  name: string;
  MalignantRisk: number;
  Confidence: number;
  prediction?: string;
  bodySite?: string;
}

interface CustomTooltipPayloadItem {
  dataKey?: string;
  name?: string;
  value?: number | string;
  payload?: ChartPoint;
}

interface ClinicalChartTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string | number;
}

function ClinicalChartTooltip({ active, payload, label }: ClinicalChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0]?.payload;
  const riskEntry = payload.find((p) => p.dataKey === 'MalignantRisk');
  const confEntry = payload.find((p) => p.dataKey === 'Confidence');

  return (
    <div className="glass-surface min-w-[180px] rounded-xl p-3 text-xs text-foreground shadow-xl">
      <div className="mb-2 flex items-center justify-between gap-3 border-b border-border/60 pb-1.5">
        <span className="font-mono font-semibold text-foreground">{label}</span>
        {point?.prediction && (
          <Badge variant={point.prediction === 'Malignant' ? 'rose' : 'emerald'}>
            {point.prediction}
          </Badge>
        )}
      </div>
      <div className="space-y-1.5">
        {riskEntry && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-[#FB7185]" />
              Malignancy Risk
            </span>
            <span className="font-mono font-bold tabular-nums text-[#BE123C] dark:text-[#FB7185]">
              {riskEntry.value}%
            </span>
          </div>
        )}
        {confEntry && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-[#6D28D9] dark:bg-[#A78BFA]" />
              Confidence
            </span>
            <span className="font-mono font-bold tabular-nums text-[#6D28D9] dark:text-[#A78BFA]">
              {confEntry.value}%
            </span>
          </div>
        )}
        {point?.bodySite && (
          <p className="pt-1 text-[11px] text-muted-foreground">
            Site: <span className="font-medium text-foreground">{point.bodySite}</span>
          </p>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage({
  onNavigate,
  onSelectRecord,
  currentUser,
}: DashboardPageProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentRecords, setRecentRecords] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSynced, setLastSynced] = useState<string>('');
  const [syncNotice, setSyncNotice] = useState<boolean>(false);

  const loadDashboardData = async (isManualRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, historyRes] = await Promise.all([
        fetchDashboardStats(),
        fetchAnalysisHistory(),
      ]);
      if (isManualRefresh) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      setStats(statsRes.stats);
      setRecentRecords(historyRes.history.slice(0, 5));
      setLastSynced(new Date().toLocaleTimeString());
      if (isManualRefresh) {
        setSyncNotice(true);
        setTimeout(() => setSyncNotice(false), 3000);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to load clinical dashboard telemetry.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData(false);
  }, [currentUser.id]);

  const chartData: ChartPoint[] =
    stats && stats.timeline_trend.length > 0
      ? stats.timeline_trend.map((item) => ({
          name: `#${item.id} (${item.timestamp.split(' ')[0].slice(5)})`,
          MalignantRisk: item.malignant_probability,
          Confidence: item.confidence_percent,
          prediction: item.prediction,
          bodySite: item.body_site,
        }))
      : [];

  const totalScans = stats ? stats.total_scans : 0;
  const malignantCount = stats ? stats.malignant_detected : 0;
  const benignCount = stats ? stats.benign_detected : 0;
  const syntheticCount = stats ? stats.synthetic_filtered : 0;

  const malignantPct = totalScans > 0 ? ((malignantCount / totalScans) * 100).toFixed(1) : '0.0';
  const benignPct = totalScans > 0 ? ((benignCount / totalScans) * 100).toFixed(1) : '0.0';

  const handleOpenRecord = (rec: HistoryRecord) => {
    if (onSelectRecord) {
      const converted = convertRecordToResultData(rec);
      onSelectRecord(converted, rec.original_image_base64 || rec.gradcam_overlay_base64 || '');
    } else {
      onNavigate('history');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-4 border-b border-border/60 pb-5 md:flex-row md:items-end">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA]">
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              Personal Telemetry Workspace
            </span>
            <Badge variant="violet" className="font-mono">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {currentUser.user_code}
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Clinical Overview, {currentUser.full_name}
          </h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>
              Role: <strong className="font-semibold text-foreground">{currentUser.role}</strong>
            </span>
            <span aria-hidden="true" className="text-border">
              |
            </span>
            <span>
              Account: <strong className="font-semibold text-foreground">{currentUser.email}</strong>
            </span>
            {lastSynced && (
              <>
                <span aria-hidden="true" className="text-border">
                  |
                </span>
                <span className="font-mono tabular-nums text-[11px]">
                  Last synced: {lastSynced}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {syncNotice && (
            <Badge variant="emerald" className="h-9 px-3">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Data Synced
            </Badge>
          )}

          <Button
            variant="outline"
            onClick={() => loadDashboardData(true)}
            disabled={loading}
            title="Refresh Database Telemetry"
            className="min-h-[44px]"
          >
            <RefreshCw
              className={cn(
                'h-4 w-4',
                loading && 'animate-spin text-[#6D28D9] dark:text-[#A78BFA]'
              )}
              aria-hidden="true"
            />
            <span>{loading ? 'Syncing...' : 'Sync DB'}</span>
          </Button>

          <Button
            onClick={() => onNavigate('new-analysis')}
            className="min-h-[44px] px-5 font-bold"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Lesion Scan</span>
          </Button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-[#BE123C] dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadDashboardData(false)}
            disabled={loading}
            className="min-h-[36px] shrink-0"
          >
            Retry
          </Button>
        </div>
      )}

      <section aria-label="Clinical Telemetry Bento Grid" className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <Card className="md:col-span-6 xl:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground">
              Total Scans
            </CardTitle>
            <div className="glass-subtle flex h-9 w-9 items-center justify-center rounded-xl text-[#6D28D9] dark:text-[#A78BFA]">
              <Camera className="h-4 w-4" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="text-3xl font-bold tracking-tight text-foreground">
              <NumberTicker value={totalScans} />
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[11px] font-medium text-[#6D28D9] dark:text-[#A78BFA]">
                Archive ID: <span className="font-mono">{currentUser.user_code}</span>
              </span>
              <Badge variant="violet">Active</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-6 xl:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground">
              High-Risk (Malignant)
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-[#BE123C] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="text-3xl font-bold tracking-tight text-[#BE123C] dark:text-rose-400">
              <NumberTicker value={malignantCount} />
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {totalScans > 0 ? `${malignantPct}% of total scans` : 'No scans yet'}
              </span>
              <Badge variant="rose">Priority</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-6 xl:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground">
              Low-Risk (Benign)
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-[#047857] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle className="h-4 w-4" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="text-3xl font-bold tracking-tight text-[#047857] dark:text-emerald-400">
              <NumberTicker value={benignCount} />
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {totalScans > 0 ? `${benignPct}% of total scans` : 'No scans yet'}
              </span>
              <Badge variant="emerald">Nominal</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-6 xl:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground">
              Quality Screened
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300 bg-[#FFFBEB] text-[#92400E] dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="text-3xl font-bold tracking-tight text-[#92400E] dark:text-amber-300">
              <NumberTicker value={syntheticCount} />
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[11px] font-medium text-[#92400E] dark:text-amber-300">
                OpenCV gate active
              </span>
              <Badge variant="amber" className="shrink-0 whitespace-nowrap">
                Optical Gate
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-12 lg:col-span-7 flex flex-col justify-between">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle>Longitudinal Risk Progression</CardTitle>
              <CardDescription className="mt-1">
                Tracks calibrated malignancy probability (%) and decision confidence across scans
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 text-[#BE123C] dark:text-[#FB7185]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FB7185]" />
                Malignancy Risk %
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#6D28D9] dark:text-[#A78BFA]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#8B5CF6]" />
                Confidence %
              </span>
            </div>
          </CardHeader>

          <CardContent>
            {loading && !stats ? (
              <div className="h-72 w-full rounded-xl bg-muted/60 motion-safe:animate-pulse" aria-busy="true" aria-label="Loading trend chart" />
            ) : error && !stats ? (
              <ClinicalEmptyState
                compact
                icon={AlertTriangle}
                title="Unable to load longitudinal trend"
                description={error}
                actionLabel="Retry"
                actionVariant="outline"
                onAction={() => loadDashboardData(false)}
                className="min-h-[288px]"
              />
            ) : chartData.length === 0 ? (
              <ClinicalEmptyState
                compact
                icon={Activity}
                title="No longitudinal trend yet"
                description="Run your first dermoscopic or clinical lesion scan to plot risk progression over time."
                actionLabel="New Lesion Scan"
                actionIcon={Plus}
                onAction={() => onNavigate('new-analysis')}
                className="min-h-[288px]"
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FB7185" stopOpacity={0.34} />
                        <stop offset="95%" stopColor="#FB7185" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="rgba(167, 139, 250, 0.16)"
                    />
                    <XAxis
                      dataKey="name"
                      stroke="rgba(167, 139, 250, 0.2)"
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                      tickLine={false}
                      axisLine={{ stroke: 'rgba(167, 139, 250, 0.2)' }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      stroke="rgba(167, 139, 250, 0.2)"
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip content={<ClinicalChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="Confidence"
                      stroke="#8B5CF6"
                      strokeWidth={2.25}
                      fill="url(#confGrad)"
                      activeDot={{ r: 4.5, strokeWidth: 0, fill: '#A78BFA' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="MalignantRisk"
                      stroke="#FB7185"
                      strokeWidth={2.25}
                      fill="url(#riskGrad)"
                      activeDot={{ r: 5, strokeWidth: 0, fill: '#FB7185' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-12 lg:col-span-5 flex flex-col">
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle>Recent Scans</CardTitle>
              <CardDescription className="mt-1">
                Select any record to inspect its Grad-CAM report
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate('history')}
              className="shrink-0 text-[#6D28D9] hover:text-[#5B21B6] dark:text-[#A78BFA] dark:hover:text-white"
            >
              <span>Full Archive</span>
              <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Button>
          </CardHeader>

          <CardContent className="flex-1">
            {loading && recentRecords.length === 0 ? (
              <div className="space-y-2.5" aria-busy="true" aria-label="Loading recent scans">
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="clinical-subcard flex items-center gap-3 rounded-xl p-3 motion-safe:animate-pulse"
                  >
                    <div className="h-12 w-12 shrink-0 rounded-lg bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-1/2 rounded bg-muted" />
                      <div className="h-3 w-1/3 rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error && recentRecords.length === 0 ? (
              <ClinicalEmptyState
                icon={AlertTriangle}
                title="Unable to load recent scans"
                description={error}
                actionLabel="Retry"
                actionVariant="outline"
                onAction={() => loadDashboardData(false)}
              />
            ) : recentRecords.length === 0 ? (
              <ClinicalEmptyState
                icon={Camera}
                title="No scans recorded yet"
                description={`Upload your first dermoscopic or clinical lesion capture to start tracking under ${currentUser.full_name}.`}
                actionLabel="New Lesion Scan"
                actionIcon={Plus}
                onAction={() => onNavigate('new-analysis')}
              />
            ) : (
              <AnimatedList delay={90}>
                {recentRecords.map((item) => {
                  const isMal = item.prediction === 'Malignant';
                  const previewImg = item.gradcam_overlay_base64 || item.original_image_base64;
                  const [datePart, timePart] = item.timestamp.split(' ');

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpenRecord(item)}
                      className="clinical-subcard group flex min-h-[60px] w-full items-center justify-between gap-3 rounded-xl p-3 text-start transition-colors hover:border-violet-400/50 hover:bg-violet-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-muted">
                          {previewImg ? (
                            <img
                              src={previewImg}
                              alt={item.filename}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-muted-foreground">
                              IMG
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <p className="truncate text-xs font-semibold text-foreground group-hover:text-[#6D28D9] dark:group-hover:text-[#A78BFA]">
                              {item.patient_tag || item.filename}
                            </p>
                            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                              <MapPin className="h-3 w-3 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
                              <span className="truncate">{item.body_site}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Badge variant={isMal ? 'rose' : 'emerald'} className="font-mono tabular-nums">
                              {item.prediction} ({item.malignant_probability}% Risk)
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5 text-end">
                        <div className="hidden font-mono text-[10px] tabular-nums text-muted-foreground sm:block">
                          <p>{datePart}</p>
                          {timePart && <p>{timePart}</p>}
                        </div>
                        <Eye
                          className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-[#6D28D9] dark:group-hover:text-[#A78BFA]"
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  );
                })}
              </AnimatedList>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
