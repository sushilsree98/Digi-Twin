'use client';

import { Tag as TagIcon, Wifi, WifiOff, Edit2, RefreshCw } from 'lucide-react';
import type { Tag } from '@digi-twin/shared';
import {
  useTagLiveData,
  resolveFields,
  resolveChartData,
  resolveSingleValue,
  formatDisplayValue,
} from '@/lib/tag-live';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LineChart } from '@/components/viewer/charts/line-chart';
import { MultiValueTable } from '@/components/viewer/multi-value-table';

interface TagItemProps {
  tag: Tag;
  isSelected: boolean;
  onSelect: (tag: Tag) => void;
  onEdit: (tag: Tag) => void;
}

function LiveValueDisplay({ tag }: { tag: Tag }) {
  const { data, isLoading, error, refresh } = useTagLiveData(tag.id, true);

  if (isLoading && !data) return <Skeleton className="h-4 w-24" />;
  if (error)
    return (
      <span className="flex items-center gap-1 text-xs text-destructive">
        <WifiOff className="h-3 w-3" />
        {error}
      </span>
    );

  const refreshBtn = (
    <button
      className="shrink-0 text-muted-foreground hover:text-foreground"
      onClick={(e) => {
        e.stopPropagation();
        void refresh();
      }}
      title="Refresh"
    >
      <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
    </button>
  );

  if (tag.displayType === 'CHART') {
    const chart = resolveChartData(tag, data);
    return (
      <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-1">
          <Wifi className="h-3 w-3 shrink-0 text-green-500" />
          <span className="text-xs text-muted-foreground">Chart</span>
          <span className="ml-auto">{refreshBtn}</span>
        </div>
        {chart.datasets.length > 0 && chart.labels.length > 0 ? (
          <LineChart data={chart} height={90} />
        ) : (
          <span className="text-xs text-muted-foreground">No chart data</span>
        )}
      </div>
    );
  }

  if (tag.displayType === 'MULTI_VALUE') {
    return (
      <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-1">
          <Wifi className="h-3 w-3 shrink-0 text-green-500" />
          <span className="text-xs text-muted-foreground">Values</span>
          <span className="ml-auto">{refreshBtn}</span>
        </div>
        <MultiValueTable fields={resolveFields(tag, data)} />
      </div>
    );
  }

  const value = resolveSingleValue(tag, data);
  const displayValue = formatDisplayValue(value);

  return (
    <div className="flex items-center gap-1">
      <Wifi className="h-3 w-3 shrink-0 text-green-500" />
      <span className="truncate text-xs text-muted-foreground" title={displayValue}>
        {displayValue}
      </span>
      <span className="ml-auto">{refreshBtn}</span>
    </div>
  );
}

function TagItem({ tag, isSelected, onSelect, onEdit }: TagItemProps) {
  return (
    <div
      className={`group flex cursor-pointer flex-col gap-1 rounded-lg border p-2.5 transition-colors
        ${isSelected ? 'border-primary/50 bg-primary/5' : 'hover:bg-muted/50'}`}
      onClick={() => onSelect(tag)}
    >
      <div className="flex items-center gap-2">
        <div className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: tag.color }} />
        <span className="flex-1 truncate text-sm font-medium">{tag.label}</span>
        <Badge
          variant={tag.dataType === 'API' ? 'default' : 'secondary'}
          className="shrink-0 text-[10px] px-1.5 py-0"
        >
          {tag.dataType === 'API' ? 'Live' : 'Static'}
        </Badge>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100"
          onClick={(e) => { e.stopPropagation(); onEdit(tag); }}
        >
          <Edit2 className="h-3 w-3" />
        </Button>
      </div>

      {tag.dataType === 'STATIC' && tag.staticValue && (
        <p className="pl-4.5 text-xs text-muted-foreground truncate">{tag.staticValue}</p>
      )}
      {tag.dataType === 'API' && (
        <div className="pl-5">
          <LiveValueDisplay tag={tag} />
        </div>
      )}
    </div>
  );
}

interface TagPanelProps {
  tags: Tag[];
  selectedTagId: string | null;
  onTagSelect: (tag: Tag) => void;
  onTagEdit: (tag: Tag) => void;
}

export function TagPanel({ tags, selectedTagId, onTagSelect, onTagEdit }: TagPanelProps) {
  if (tags.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
        <TagIcon className="h-8 w-8 opacity-30" />
        <p>No tags yet.</p>
        <p className="text-xs">Enable tag mode and click the model to add tags.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {tags.map((tag) => (
        <TagItem
          key={tag.id}
          tag={tag}
          isSelected={selectedTagId === tag.id}
          onSelect={onTagSelect}
          onEdit={onTagEdit}
        />
      ))}
    </div>
  );
}
