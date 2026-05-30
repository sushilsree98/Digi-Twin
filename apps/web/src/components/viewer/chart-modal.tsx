'use client';

import { RefreshCw, WifiOff } from 'lucide-react';
import type { Tag } from '@digi-twin/shared';
import { useTagLiveData, resolveChartData } from '@/lib/tag-live';
import { LineChart } from '@/components/viewer/charts/line-chart';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface Props {
  tag: Tag | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function deriveXLabel(tag: Tag): string {
  const cfg = tag.chartConfig;
  return cfg?.xLabel || cfg?.xPath || 'X';
}

function deriveYLabel(tag: Tag): string {
  const cfg = tag.chartConfig;
  if (cfg?.yLabel) return cfg.yLabel;
  const series = cfg?.yFields ?? [];
  if (series.length === 1) return series[0].label || series[0].valuePath || 'Value';
  return 'Value';
}

export function ChartModal({ tag, open, onOpenChange }: Props) {
  const isApi = tag?.dataType === 'API';
  const { data, isLoading, error, refresh } = useTagLiveData(tag?.id ?? null, open && isApi);

  const chart = tag ? resolveChartData(tag, data) : { labels: [], datasets: [] };
  const hasData = chart.datasets.length > 0 && chart.labels.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2 pr-16">
            {tag && (
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: tag.color }}
              />
            )}
            <DialogTitle className="truncate text-left">
              {tag?.label ?? 'Chart'}
            </DialogTitle>
          </div>
        </DialogHeader>

        {/* Aligned with the DialogContent's built-in close button (top-4 right-4). */}
        <button
          type="button"
          className="absolute right-12 top-4 rounded-sm text-muted-foreground opacity-70 transition-opacity hover:opacity-100"
          title="Refresh"
          onClick={() => void refresh()}
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>

        <div className="w-full">
          {isLoading && !data ? (
            <div className="flex h-[440px] items-center justify-center gap-2 text-sm text-muted-foreground">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              Loading chart…
            </div>
          ) : error ? (
            <div className="flex h-[440px] items-center justify-center gap-2 text-sm text-destructive">
              <WifiOff className="h-4 w-4" />
              {error}
            </div>
          ) : !hasData ? (
            <div className="flex h-[440px] items-center justify-center text-sm text-muted-foreground">
              No chart data available.
            </div>
          ) : (
            tag && (
              <LineChart
                data={chart}
                height={440}
                xLabel={deriveXLabel(tag)}
                yLabel={deriveYLabel(tag)}
                showLegend
              />
            )
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
