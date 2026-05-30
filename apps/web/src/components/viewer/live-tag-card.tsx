'use client';

import { RefreshCw, X, WifiOff } from 'lucide-react';
import type { Tag, TagLive } from '@digi-twin/shared';
import {
  resolveFields,
  resolveChartData,
  resolveSingleValue,
  formatDisplayValue,
} from '@/lib/tag-live';
import { LineChart } from '@/components/viewer/charts/line-chart';
import { MultiValueTable } from '@/components/viewer/multi-value-table';

interface Props {
  tag: Tag;
  data: TagLive | null;
  isLoading: boolean;
  error: string;
  onRefresh: () => void;
  onClose?: () => void;
}

export function LiveTagCard({ tag, data, isLoading, error, onRefresh, onClose }: Props) {
  const isApi = tag.dataType === 'API';

  const renderBody = () => {
    if (!isApi) {
      return (
        <p className="break-words text-sm font-medium">
          {tag.staticValue || <span className="text-muted-foreground">No value</span>}
        </p>
      );
    }

    if (isLoading && !data) {
      return (
        <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
          <div className="h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Loading…
        </div>
      );
    }

    if (error) {
      return (
        <p className="flex items-center gap-1 py-1 text-xs text-destructive">
          <WifiOff className="h-3 w-3" />
          {error}
        </p>
      );
    }

    if (tag.displayType === 'CHART') {
      const chart = resolveChartData(tag, data);
      if (chart.datasets.length === 0 || chart.labels.length === 0) {
        return <p className="py-1 text-xs text-muted-foreground">No chart data.</p>;
      }
      return <LineChart data={chart} height={150} />;
    }

    if (tag.displayType === 'MULTI_VALUE') {
      return <MultiValueTable fields={resolveFields(tag, data)} />;
    }

    const value = resolveSingleValue(tag, data);
    return <p className="break-words text-lg font-semibold">{formatDisplayValue(value)}</p>;
  };

  return (
    <div
      className="w-64 rounded-lg border bg-background/95 p-3 shadow-xl backdrop-blur"
      style={{ pointerEvents: 'auto' }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-2 flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: tag.color }}
        />
        <span className="flex-1 truncate text-sm font-medium" title={tag.label}>
          {tag.label}
        </span>
        {isApi && (
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground"
            title="Refresh"
            onClick={(e) => {
              e.stopPropagation();
              onRefresh();
            }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        )}
        {onClose && (
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground"
            title="Close"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="max-h-48 overflow-auto">{renderBody()}</div>
    </div>
  );
}
