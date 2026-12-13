import { useEffect, useState } from 'react';
import {
  Search,
  Eye,
  Trash2,
  Database,
  MapPin,
  AlertCircle,
  RefreshCw,
  Activity,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import {
  fetchAnalysisHistory,
  deleteHistoryItem,
  HistoryRecord,
  AnalysisResultData,
  convertRecordToResultData,
  UserProfile,
} from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ClinicalEmptyState } from '@/components/ui/clinical-empty-state';
import { SegmentedControl, type SegmentedOption } from '@/components/ui/segmented-control';
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip';

interface HistoryPageProps {
  onViewDetails: (result?: AnalysisResultData, imageUrl?: string) => void;
  currentUser: UserProfile;
}

type HistoryFilter = 'ALL' | 'Malignant' | 'Benign';

const FILTER_OPTIONS: SegmentedOption<HistoryFilter>[] = [
  { value: 'ALL', label: 'All' },
  { value: 'Malignant', label: 'Malignant' },
  { value: 'Benign', label: 'Benign' },
];

export default function HistoryPage({ onViewDetails, currentUser }: HistoryPageProps) {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<HistoryFilter>('ALL');
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchAnalysisHistory();
      setRecords(res.history);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not load diagnostic history.';
      setLoadError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [currentUser.id]);

  const handleDelete = async (id: number) => {
    setConfirmDeleteId(null);
    setDeleteError(null);
    setDeletingId(id);
    try {
      await deleteHistoryItem(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete diagnostic record. Please try again.';
      setDeleteError(message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleInspect = (rec: HistoryRecord) => {
    const converted = convertRecordToResultData(rec);
    onViewDetails(converted, rec.original_image_base64 || rec.gradcam_overlay_base64 || '');
  };

  const filteredRecords = records.filter((row) => {
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !query ||
      row.filename.toLowerCase().includes(query) ||
      (row.patient_tag && row.patient_tag.toLowerCase().includes(query)) ||
      (row.body_site && row.body_site.toLowerCase().includes(query));
    const matchesFilter = filterType === 'ALL' || row.prediction === filterType;
    return matchesSearch && matchesFilter;
  });

  const malignantCount = records.filter((r) => r.prediction === 'Malignant').length;
  const benignCount = records.filter((r) => r.prediction === 'Benign').length;

  return (
    <TooltipProvider delayDuration={200}>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:p-8 space-y-6">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <Card className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="violet">
                  <Database className="w-3.5 h-3.5" />
                  <span>Private Archive</span>
                </Badge>
                <Badge variant="outline" className="font-mono tabular-nums">
                  {currentUser.user_code}
                </Badge>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground text-balance">
                {currentUser.full_name}&apos;s Diagnostic History
              </h1>
              <p className="text-xs text-muted-foreground max-w-[62ch] leading-relaxed">
                Inspect archived Grad-CAM saliency overlays and monitor longitudinal lesion risk metrics over time.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={loadHistory}
                disabled={loading}
                className="min-h-[44px] sm:min-h-[36px]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh Archive</span>
              </Button>
            </div>
          </Card>

          <div className="lg:col-span-6 grid grid-cols-3 gap-3">
            <Card className="p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 text-muted-foreground">
                <span className="text-[11px] font-semibold">Total Scans</span>
                <Activity className="w-4 h-4 text-primary-text shrink-0" />
              </div>
              <div className="mt-3 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-foreground">
                {records.length}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Archived records</p>
            </Card>

            <Card className="p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 text-muted-foreground">
                <span className="text-[11px] font-semibold">Malignant</span>
                <ShieldAlert className="w-4 h-4 text-[#BE123C] dark:text-rose-400 shrink-0" />
              </div>
              <div className="mt-3 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#BE123C] dark:text-rose-400">
                {malignantCount}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">High-priority</p>
            </Card>

            <Card className="p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 text-muted-foreground">
                <span className="text-[11px] font-semibold">Benign</span>
                <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-emerald-400 shrink-0" />
              </div>
              <div className="mt-3 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#047857] dark:text-emerald-400">
                {benignCount}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Low-risk</p>
            </Card>
          </div>
        </section>

        {loadError && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-[#BE123C] dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{loadError}</span>
            </div>
            <Button variant="outline" size="sm" onClick={loadHistory} className="shrink-0">
              Retry
            </Button>
          </div>
        )}

        {deleteError && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-[#BE123C] dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{deleteError}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteError(null)}
              className="shrink-0 text-current"
            >
              Dismiss
            </Button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md min-w-0">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-muted-foreground absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              aria-label="Search archive by tag, body site, or filename"
              placeholder="Search by tag, body site, or file..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="glass-subtle w-full min-h-[44px] rounded-xl ps-10 pe-4 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <SegmentedControl<HistoryFilter>
            options={FILTER_OPTIONS}
            value={filterType}
            onChange={setFilterType}
            layoutId="history-filter"
            size="md"
            ariaLabel="Filter history by diagnosis"
            className="w-full sm:w-auto justify-between sm:justify-start"
          />
        </div>

        <Card className="hidden md:block overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="bg-muted/60 text-muted-foreground border-b border-border uppercase tracking-wider text-[11px]">
                  <tr>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-start">Scan Preview</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-start">Label / File</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-start">Body Site</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-start">Timestamp</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-start">Diagnosis</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-start">Malignant Risk</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-foreground">
                  {loading ? (
                    Array.from({ length: 4 }).map((_, idx) => (
                      <tr key={idx}>
                        <td colSpan={7} className="px-4 py-4">
                          <div className="h-10 w-full rounded-xl bg-muted/70 motion-safe:animate-pulse" />
                        </td>
                      </tr>
                    ))
                  ) : filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6">
                        <ClinicalEmptyState
                          icon={records.length === 0 ? Database : Search}
                          title={
                            records.length === 0
                              ? 'No archived scans yet'
                              : 'No matching diagnostic records'
                          }
                          description={
                            records.length === 0
                              ? `No diagnostic records found for ${currentUser.full_name}. Run a new lesion scan to start your longitudinal archive.`
                              : 'No diagnostic records match the current search or diagnosis filter.'
                          }
                          actionLabel={records.length > 0 ? 'Reset Filters' : undefined}
                          actionVariant="outline"
                          onAction={
                            records.length > 0
                              ? () => {
                                  setSearchTerm('');
                                  setFilterType('ALL');
                                }
                              : undefined
                          }
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((row) => {
                      const isMal = row.prediction === 'Malignant';
                      const thumbSrc = row.gradcam_overlay_base64 || row.original_image_base64 || '';
                      return (
                        <tr key={row.id} className="hover:bg-muted/40 transition-colors">
                          <td className="px-4 py-3.5">
                            <div className="w-12 h-12 rounded-xl bg-surface-elevated border border-border overflow-hidden shrink-0">
                              {thumbSrc ? (
                                <img
                                  src={thumbSrc}
                                  alt={row.filename}
                                  className="w-full h-full object-cover"
                                />
                              ) : null}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 min-w-0">
                            <p className="font-semibold text-foreground">{row.patient_tag || 'Unlabeled Scan'}</p>
                            <p className="text-[11px] font-mono text-muted-foreground truncate max-w-[220px]">
                              {row.filename}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center gap-1.5 text-foreground/90">
                              <MapPin className="w-3.5 h-3.5 text-primary-text shrink-0" />
                              <span>{row.body_site || 'Unspecified'}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-mono tabular-nums text-muted-foreground">
                            {row.timestamp}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge variant={isMal ? 'rose' : 'emerald'}>
                              {row.prediction}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5 font-mono tabular-nums font-semibold text-foreground">
                            {row.malignant_probability}%
                          </td>
                          <td className="px-4 py-3.5 text-end">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => handleInspect(row)}
                                    aria-label={`Inspect Grad-CAM HUD for ${row.filename}`}
                                    className="h-9 w-9"
                                  >
                                    <Eye className="w-4 h-4 text-primary-text" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Inspect Grad-CAM HUD</TooltipContent>
                              </Tooltip>

                              {confirmDeleteId === row.id ? (
                                <div
                                  className="inline-flex items-center gap-1"
                                  onKeyDown={(e) => {
                                    if (e.key === 'Escape' && deletingId !== row.id) {
                                      setConfirmDeleteId(null);
                                    }
                                  }}
                                >
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    disabled={deletingId === row.id}
                                    onClick={() => handleDelete(row.id)}
                                    aria-label={`Confirm delete record ${row.filename}`}
                                    className="h-9 px-2.5 text-[11px]"
                                  >
                                    {deletingId === row.id ? 'Deleting...' : 'Confirm'}
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    autoFocus
                                    disabled={deletingId === row.id}
                                    onClick={() => setConfirmDeleteId(null)}
                                    aria-label="Cancel delete"
                                    className="h-9 px-2 text-[11px]"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              ) : (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="icon"
                                      disabled={deletingId === row.id}
                                      onClick={() => setConfirmDeleteId(row.id)}
                                      aria-label={`Delete record ${row.filename}`}
                                      className="h-9 w-9 hover:border-rose-300 hover:bg-rose-50 hover:text-[#BE123C] dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Delete Record</TooltipContent>
                                </Tooltip>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <div className="md:hidden space-y-3">
          {loading ? (
            Array.from({ length: 3 }).map((_, idx) => (
              <Card key={idx} className="p-4">
                <div className="h-24 w-full rounded-xl bg-muted/70 motion-safe:animate-pulse" />
              </Card>
            ))
          ) : filteredRecords.length === 0 ? (
            <ClinicalEmptyState
              icon={records.length === 0 ? Database : Search}
              title={
                records.length === 0
                  ? 'No archived scans yet'
                  : 'No matching diagnostic records'
              }
              description={
                records.length === 0
                  ? `No diagnostic records found for ${currentUser.full_name}.`
                  : 'No diagnostic records match the current filter.'
              }
              actionLabel={records.length > 0 ? 'Reset Filters' : undefined}
              actionVariant="outline"
              onAction={
                records.length > 0
                  ? () => {
                      setSearchTerm('');
                      setFilterType('ALL');
                    }
                  : undefined
              }
            />
          ) : (
            filteredRecords.map((row) => {
              const isMal = row.prediction === 'Malignant';
              const thumbSrc = row.gradcam_overlay_base64 || row.original_image_base64 || '';
              return (
                <Card key={row.id} className="p-4 space-y-3.5 overflow-hidden">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-14 h-14 rounded-xl bg-surface-elevated border border-border overflow-hidden shrink-0">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt={row.filename}
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-foreground truncate">
                          {row.patient_tag || 'Unlabeled Scan'}
                        </p>
                        <Badge variant={isMal ? 'rose' : 'emerald'} className="shrink-0">
                          {row.prediction}
                        </Badge>
                      </div>
                      <p className="text-[11px] font-mono text-muted-foreground truncate">
                        {row.filename}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl clinical-subcard p-3 text-xs">
                    <div className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Body Site
                      </span>
                      <span className="mt-0.5 inline-flex items-center gap-1 font-medium text-foreground truncate max-w-full">
                        <MapPin className="w-3 h-3 text-primary-text shrink-0" />
                        <span className="truncate">{row.body_site || 'Unspecified'}</span>
                      </span>
                    </div>
                    <div className="text-end">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Malignant Risk
                      </span>
                      <span className="mt-0.5 block font-mono tabular-nums font-bold text-foreground">
                        {row.malignant_probability}%
                      </span>
                    </div>
                    <div className="col-span-2 pt-1 border-t border-border/60 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-muted-foreground">Recorded</span>
                      <span className="font-mono tabular-nums text-foreground/90">{row.timestamp}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      variant="default"
                      onClick={() => handleInspect(row)}
                      className="w-full min-h-[44px]"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Inspect</span>
                    </Button>
                    {confirmDeleteId === row.id ? (
                      <div
                        className="grid grid-cols-2 gap-1.5"
                        onKeyDown={(e) => {
                          if (e.key === 'Escape' && deletingId !== row.id) {
                            setConfirmDeleteId(null);
                          }
                        }}
                      >
                        <Button
                          variant="destructive"
                          disabled={deletingId === row.id}
                          onClick={() => handleDelete(row.id)}
                          className="w-full min-h-[44px] px-2 text-xs"
                        >
                          {deletingId === row.id ? 'Deleting...' : 'Confirm'}
                        </Button>
                        <Button
                          variant="outline"
                          autoFocus
                          disabled={deletingId === row.id}
                          onClick={() => setConfirmDeleteId(null)}
                          className="w-full min-h-[44px] px-2 text-xs"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        disabled={deletingId === row.id}
                        onClick={() => setConfirmDeleteId(row.id)}
                        className="w-full min-h-[44px] border-rose-200 text-[#BE123C] hover:bg-rose-50 dark:border-rose-500/35 dark:text-rose-300 dark:hover:bg-rose-500/15"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{deletingId === row.id ? 'Deleting...' : 'Delete'}</span>
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
