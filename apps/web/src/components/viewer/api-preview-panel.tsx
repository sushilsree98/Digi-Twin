'use client';

import { useState } from 'react';
import { Play, ChevronDown, ChevronUp } from 'lucide-react';
import type { HttpMethod } from '@digi-twin/shared';
import { tagApi, ApiError } from '@/lib/api';
import { collectJsonPaths, getNestedValue } from '@/lib/json-paths';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Props {
  endpoint: string;
  method: HttpMethod;
  headers: Record<string, string>;
  responsePath: string;
  onPathSelect: (path: string) => void;
}

function formatValue(value: unknown): string {
  if (value === undefined) return '—';
  if (value === null) return 'null';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function ApiPreviewPanel({
  endpoint,
  method,
  headers,
  responsePath,
  onPathSelect,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [body, setBody] = useState<unknown>(null);
  const [resolvedValue, setResolvedValue] = useState<unknown>(undefined);
  const [showJson, setShowJson] = useState(false);
  const [fetched, setFetched] = useState(false);

  const handleTest = async () => {
    if (!endpoint?.trim()) {
      setError('Enter an API endpoint URL first');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await tagApi.preview({
        apiEndpoint: endpoint,
        apiMethod: method,
        apiHeaders: headers,
        apiResponsePath: responsePath,
      });
      setBody(result.body);
      setResolvedValue(result.value);
      setFetched(true);
      setShowJson(true);
    } catch (err) {
      setBody(null);
      setResolvedValue(undefined);
      setFetched(false);
      setError(err instanceof ApiError ? err.message : 'Failed to fetch API');
    } finally {
      setLoading(false);
    }
  };

  const pathOptions = body !== null ? collectJsonPaths(body) : [];

  const handlePathClick = (path: string) => {
    onPathSelect(path);
    if (body !== null) {
      setResolvedValue(getNestedValue(body, path));
    }
  };

  return (
    <div className="space-y-2 rounded-lg border bg-muted/30 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium">API preview</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 gap-1 text-xs"
          disabled={loading || !endpoint?.trim()}
          onClick={() => void handleTest()}
        >
          <Play className="h-3 w-3" />
          {loading ? 'Testing…' : 'Test API'}
        </Button>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {fetched && !error && (
        <>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Resolved value</p>
            <p className="break-all rounded bg-background px-2 py-1 font-mono text-xs">
              {resolvedValue === undefined ? (
                <span className="text-muted-foreground">No value at path</span>
              ) : (
                formatValue(resolvedValue)
              )}
            </p>
          </div>

          {pathOptions.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Pick a path</p>
              <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto">
                {pathOptions.map((opt) => (
                  <button
                    key={opt.path}
                    type="button"
                    title={`${opt.preview}`}
                    onClick={() => handlePathClick(opt.path)}
                    className="inline-flex items-center gap-1"
                  >
                    <Badge
                      variant={responsePath === opt.path ? 'default' : 'outline'}
                      className="cursor-pointer font-mono text-[10px]"
                    >
                      {opt.path}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            className="flex w-full items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => setShowJson((v) => !v)}
          >
            {showJson ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            Raw response
          </button>
          {showJson && (
            <pre className="max-h-32 overflow-auto rounded bg-background p-2 text-[10px] leading-relaxed">
              {JSON.stringify(body, null, 2)}
            </pre>
          )}
        </>
      )}
    </div>
  );
}
