import React, { useState } from 'react';
import {
  Sparkles,
  Droplets,
  Sun,
  Flame,
  Eye,
  Trash2,
  RefreshCw,
  AlertCircle,
  Plus,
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
import { SkinCareHistoryRecord, UserProfile } from '@/services/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { NumberTicker } from '@/components/ui/number-ticker';
import { AnimatedList } from '@/components/ui/animated-list';
import { ClinicalEmptyState } from '@/components/ui/clinical-empty-state';

interface SkinCareDashboardPageProps {
  currentUser: UserProfile;
  skincareHistory: SkinCareHistoryRecord[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onNewScan: () => void;
  onOpenRecord: (record: SkinCareHistoryRecord) => void;
  onDeleteRecord: (id: number, e: React.MouseEvent) => Promise<void> | void;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}

function SkinCareChartTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="glass-surface rounded-xl px-3.5 py-2.5 text-xs shadow-xl">
      <p className="font-mono text-[11px] font-semibold text-foreground mb-1.5">{label}</p>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {entry.value}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SkinCareDashboardPage({
  currentUser,
  skincareHistory,
  loading,
  error,
  onRefresh,
  onNewScan,
  onOpenRecord,
  onDeleteRecord,
}: SkinCareDashboardPageProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleConfirmDelete = async (id: number, e: React.MouseEvent) => {
    setDeletingId(id);
    try {
      await onDeleteRecord(id, e);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const totalCareScans = skincareHistory.length;
  const avgRedness =
    totalCareScans > 0
      ? Number(
          (
            skincareHistory.reduce((acc, r) => acc + r.redness_index, 0) /
            totalCareScans
          ).toFixed(1)
        )
      : 0;
  const avgPigment =
    totalCareScans > 0
      ? Number(
          (
            skincareHistory.reduce((acc, r) => acc + r.pigmentation_index, 0) /
            totalCareScans
          ).toFixed(1)
        )
      : 0;
  const latestSkinType =
    totalCareScans > 0 ? skincareHistory[0].skin_type : 'Not Set Yet';

  const careChartData =
    totalCareScans > 0
      ? [...skincareHistory]
          .reverse()
          .slice(-12)
          .map((item) => ({
            name: `#${item.id} (${item.timestamp.split(' ')[0].slice(5)})`,
            Redness: item.redness_index,
            DarkSpots: item.pigmentation_index,
          }))
      : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="teal">
              <Sparkles className="h-3 w-3" /> DermCare v4 Workspace
            </Badge>
            <span className="font-mono text-[11px] text-muted-foreground">
              {currentUser.user_code}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            Skin Care &amp; Acne Dashboard
          </h1>
          <p className="text-xs text-muted-foreground">
            Track erythema redness reduction, PIH pigmentation trends, and saved pharmacy routines for{' '}
            <span className="font-semibold text-foreground">{currentUser.full_name}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" onClick={onRefresh} disabled={loading} className="min-h-[44px]">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Syncing...' : 'Sync Routine DB'}</span>
          </Button>
          <Button onClick={onNewScan} className="min-h-[44px]">
            <Plus className="h-4 w-4" />
            <span>New Acne / Blemish Scan</span>
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-[#BE123C] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={loading}
            className="min-h-[36px] shrink-0"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Bento KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Saved Skin Care Scans</span>
            <span className="glass-subtle flex h-8 w-8 items-center justify-center rounded-lg text-[#6D28D9] dark:text-[#A78BFA]">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-foreground">
            <NumberTicker value={totalCareScans} />
          </div>
          <p className="text-[11px] font-medium text-[#6D28D9] dark:text-[#A78BFA]">
            Stored in user-isolated archive
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Avg. Erythema (Redness)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-[#BE123C] dark:bg-rose-500/20 dark:text-[#FB7185]">
              <Flame className="h-4 w-4" />
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-[#BE123C] dark:text-[#FB7185]">
            <NumberTicker value={avgRedness} decimalPlaces={1} />%
          </div>
          <p className="text-[11px] text-muted-foreground">CIELAB a* inflammatory index</p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Avg. PIH (Dark Spots)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-[#92400E] dark:bg-amber-500/20 dark:text-amber-300">
              <Sun className="h-4 w-4" />
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-[#92400E] dark:text-amber-300">
            <NumberTicker value={avgPigment} decimalPlaces={1} />%
          </div>
          <p className="text-[11px] text-muted-foreground">Post-acne hyperpigmentation</p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Latest Skin Profile</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-[#0369A1] dark:bg-sky-400/20 dark:text-[#38BDF8]">
              <Droplets className="h-4 w-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold tracking-tight text-foreground truncate">
            {latestSkinType}
          </div>
          <p className="text-[11px] text-muted-foreground">Calibrated to pharmacy matrix</p>
        </Card>
      </div>

      {/* Main Bento Grid: Chart + History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 flex flex-col">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 space-y-0">
            <div>
              <CardTitle>Acne Redness &amp; Dark Spots Progression</CardTitle>
              <CardDescription>
                Tracks Erythema (%) &amp; PIH Pigmentation (%) across saved scans
              </CardDescription>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-[#BE123C] dark:text-[#FB7185]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FB7185]" /> Redness %
              </span>
              <span className="flex items-center gap-1.5 text-[#6D28D9] dark:text-[#A78BFA]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#8B5CF6]" /> Dark Spots %
              </span>
            </div>
          </CardHeader>
          <CardContent className="flex-1">
            {loading && totalCareScans === 0 ? (
              <div className="h-72 w-full rounded-xl bg-muted/60 motion-safe:animate-pulse" aria-busy="true" aria-label="Loading skincare biomarker trend" />
            ) : error && totalCareScans === 0 ? (
              <ClinicalEmptyState
                compact
                icon={AlertCircle}
                title="Unable to load biomarker trend"
                description={error}
                actionLabel="Retry"
                actionVariant="outline"
                onAction={onRefresh}
                className="min-h-[288px]"
              />
            ) : careChartData.length === 0 ? (
              <ClinicalEmptyState
                compact
                icon={Sparkles}
                title="No biomarker trend yet"
                description="Scan your first facial capture to track CIELAB erythema redness and PIH dark spots over time."
                actionLabel="New Acne / Blemish Scan"
                actionIcon={Plus}
                onAction={onNewScan}
                className="min-h-[288px]"
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={careChartData}>
                    <defs>
                      <linearGradient id="scRedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FB7185" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#FB7185" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="scPihGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.34} />
                        <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(167, 139, 250, 0.16)" />
                    <XAxis
                      dataKey="name"
                      stroke="rgba(167, 139, 250, 0.25)"
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="rgba(167, 139, 250, 0.25)"
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                      domain={[0, 100]}
                      tickLine={false}
                    />
                    <Tooltip content={<SkinCareChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="DarkSpots"
                      stroke="#8B5CF6"
                      strokeWidth={2.25}
                      fill="url(#scPihGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="Redness"
                      stroke="#FB7185"
                      strokeWidth={2.25}
                      fill="url(#scRedGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader className="space-y-1">
            <CardTitle>Saved Acne &amp; Routine History</CardTitle>
            <CardDescription>
              Select any record to reopen its prescription &amp; PDF export
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            {loading && skincareHistory.length === 0 ? (
              <div className="space-y-2.5" aria-busy="true" aria-label="Loading skincare history">
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="clinical-subcard flex items-center gap-3 rounded-xl p-3 motion-safe:animate-pulse"
                  >
                    <div className="h-11 w-11 shrink-0 rounded-lg bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-1/2 rounded bg-muted" />
                      <div className="h-3 w-1/3 rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error && skincareHistory.length === 0 ? (
              <ClinicalEmptyState
                icon={AlertCircle}
                title="Unable to load skincare history"
                description={error}
                actionLabel="Retry"
                actionVariant="outline"
                onAction={onRefresh}
              />
            ) : skincareHistory.length === 0 ? (
              <ClinicalEmptyState
                icon={Sparkles}
                title="No skin care scans recorded yet"
                description={`Capture your first blemish scan under ${currentUser.full_name} to save prescriptions and AM/PM routines.`}
                actionLabel="Scan your first blemish"
                actionIcon={Plus}
                actionVariant="outline"
                onAction={onNewScan}
              />
            ) : (
              <AnimatedList className="max-h-80 overflow-y-auto pe-1" delay={140}>
                {skincareHistory.map((item) => {
                  const confirming = confirmDeleteId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="clinical-subcard group flex items-center justify-between gap-2 rounded-xl p-2.5 transition-colors hover:border-violet-400/50"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenRecord(item)}
                        className="flex min-h-[44px] flex-1 min-w-0 items-center gap-3 rounded-lg px-1 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                      >
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-muted">
                          <img
                            src={item.annotated_map_base64 || item.original_image_base64}
                            alt={item.filename}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-foreground group-hover:text-[#6D28D9] dark:group-hover:text-[#A78BFA]">
                            {item.detected_condition}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Badge variant="violet">{item.skin_type}</Badge>
                            <span className="font-mono text-[10px] tabular-nums text-[#BE123C] dark:text-[#FB7185]">
                              Redness {item.redness_index}%
                            </span>
                          </div>
                        </div>
                        <span className="hidden sm:inline font-mono text-[10px] text-muted-foreground tabular-nums shrink-0">
                          {item.timestamp.split(' ')[0]}
                        </span>
                        <Eye
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-[#6D28D9] dark:group-hover:text-[#A78BFA]"
                        />
                      </button>

                      <div
                        className="flex items-center gap-1 shrink-0"
                        onKeyDown={(e) => {
                          if (e.key === 'Escape' && confirming && deletingId !== item.id) {
                            setConfirmDeleteId(null);
                          }
                        }}
                      >
                        {confirming ? (
                          <>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              disabled={deletingId === item.id}
                              onClick={(e) => handleConfirmDelete(item.id, e)}
                              aria-label={`Confirm delete scan ${item.detected_condition}`}
                              className="h-9 min-h-[44px] px-2.5 text-[11px]"
                            >
                              {deletingId === item.id ? 'Deleting...' : 'Confirm'}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              autoFocus
                              disabled={deletingId === item.id}
                              onClick={() => setConfirmDeleteId(null)}
                              aria-label="Cancel delete"
                              className="h-9 min-h-[44px] px-2 text-[11px]"
                            >
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete scan ${item.detected_condition}`}
                            className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-rose-50 hover:text-[#BE123C] dark:hover:bg-rose-500/15 dark:hover:text-rose-300 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </AnimatedList>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
