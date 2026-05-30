'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Tag, TagLive, TagLiveSource } from '@digi-twin/shared';
import { tagApi, ApiError } from '@/lib/api';
import { getNestedValue } from '@/lib/json-paths';

export interface ResolvedField {
  id: string;
  label: string;
  value: unknown;
  color: string;
}

export interface ChartDataset {
  label: string;
  data: number[];
  borderColor: string;
  backgroundColor: string;
}

export interface ChartData {
  labels: string[];
  datasets: ChartDataset[];
}

function buildSourceMap(live: TagLive | null): Map<string, TagLiveSource> {
  const map = new Map<string, TagLiveSource>();
  if (live) {
    for (const source of live.sources) map.set(source.id, source);
  }
  return map;
}

/**
 * Resolve the body for a field/series. Prefers the referenced source; if the
 * id can't be matched but the tag only has a single source, that one is used
 * (covers legacy / single-endpoint tags).
 */
function pickBody(
  map: Map<string, TagLiveSource>,
  sourceId: string | undefined,
  live: TagLive | null
): unknown {
  if (sourceId) {
    const exact = map.get(sourceId);
    if (exact) return exact.body;
  }
  if (live && live.sources.length === 1) return live.sources[0].body;
  return undefined;
}

export function formatDisplayValue(value: unknown): string {
  if (value === undefined) return '—';
  if (value === null) return 'null';
  if (typeof value === 'object') {
    const json = JSON.stringify(value);
    return json.length > 80 ? `${json.slice(0, 77)}…` : json;
  }
  return String(value);
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const n = parseFloat(value);
    return Number.isNaN(n) ? 0 : n;
  }
  return 0;
}

function formatLabel(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') {
    // Render ISO-like timestamps as a compact local time.
    const ts = Date.parse(value);
    if (!Number.isNaN(ts) && /\d{4}-\d{2}-\d{2}T/.test(value)) {
      return new Date(ts).toLocaleTimeString();
    }
    return value;
  }
  return String(value);
}

/**
 * Resolve the configured fields of a tag against live source bodies. Falls
 * back to the legacy single `apiResponsePath` when no fields are configured.
 */
export function resolveFields(tag: Tag, live: TagLive | null): ResolvedField[] {
  const map = buildSourceMap(live);
  let fields = tag.fields ?? [];

  if (fields.length === 0 && tag.apiResponsePath !== undefined) {
    fields = [
      {
        id: 'legacy',
        label: tag.label,
        sourceId: '',
        path: tag.apiResponsePath,
        color: tag.color,
      },
    ];
  }

  return fields.map((field) => {
    const body = pickBody(map, field.sourceId, live);
    const value = getNestedValue(body, field.path);
    return {
      id: field.id,
      label: field.label || field.path || 'value',
      value,
      color: field.color || tag.color,
    };
  });
}

/** Resolve a single representative value for a tag (SINGLE_VALUE / markers). */
export function resolveSingleValue(tag: Tag, live: TagLive | null): unknown {
  const fields = resolveFields(tag, live);
  return fields[0]?.value;
}

/** Build a Chart.js-compatible dataset object from a tag's chart config. */
export function resolveChartData(tag: Tag, live: TagLive | null): ChartData {
  const cfg = tag.chartConfig;
  if (!cfg) return { labels: [], datasets: [] };

  const map = buildSourceMap(live);

  const labelBody = pickBody(map, cfg.sourceId, live);
  const labelArr = getNestedValue(labelBody, cfg.arrayPath);
  const labels = Array.isArray(labelArr)
    ? labelArr.map((item) => formatLabel(cfg.xPath ? getNestedValue(item, cfg.xPath) : item))
    : [];

  const datasets: ChartDataset[] = (cfg.yFields ?? []).map((series) => {
    const body = pickBody(map, series.sourceId || cfg.sourceId, live);
    const arr = getNestedValue(body, series.arrayPath || cfg.arrayPath);
    const data = Array.isArray(arr)
      ? arr.map((item) => toNumber(series.valuePath ? getNestedValue(item, series.valuePath) : item))
      : [];
    return {
      label: series.label || series.valuePath || 'series',
      data,
      borderColor: series.color,
      // Solid fill so the legend swatch and points render in the series color
      // (the line area itself is not filled).
      backgroundColor: series.color,
    };
  });

  return { labels, datasets };
}

/**
 * Fetch a tag's live data once when `enabled` becomes true, with a manual
 * `refresh()`. No automatic polling (per product decision).
 */
export function useTagLiveData(tagId: string | null, enabled: boolean) {
  const [data, setData] = useState<TagLive | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const liveFetchRan = useRef(false);

  const refresh = useCallback(async () => {
    if (!tagId) return;
    setIsLoading(true);
    setError('');
    try {
      const live = await tagApi.getLive(tagId);
      setData(live);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to fetch');
    } finally {
      setIsLoading(false);
    }
  }, [tagId]);

  useEffect(() => {
    liveFetchRan.current = false;
  }, [tagId]);

  useEffect(() => {
    if (!enabled || !tagId) {
      liveFetchRan.current = false;
      return;
    }
    if (liveFetchRan.current) return;
    liveFetchRan.current = true;
    void refresh();
  }, [enabled, tagId, refresh]);

  return { data, isLoading, error, refresh };
}
