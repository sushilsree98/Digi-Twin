export interface JsonPathOption {
  path: string;
  preview: string;
}

export function getNestedValue(obj: unknown, path: string): unknown {
  if (!path) return obj;
  return path.split('.').reduce((current: unknown, key) => {
    if (current && typeof current === 'object' && key in (current as object)) {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

const MAX_PATHS = 40;

function formatPreview(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'object') return Array.isArray(value) ? `[${value.length}]` : '{…}';
  const str = String(value);
  return str.length > 40 ? `${str.slice(0, 37)}…` : str;
}

export function collectJsonPaths(obj: unknown, prefix = '', acc: JsonPathOption[] = []): JsonPathOption[] {
  if (acc.length >= MAX_PATHS) return acc;

  if (obj === null || typeof obj !== 'object') {
    if (prefix) {
      acc.push({ path: prefix, preview: formatPreview(obj) });
    }
    return acc;
  }

  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length && acc.length < MAX_PATHS; i++) {
      const next = prefix ? `${prefix}.${i}` : String(i);
      const item = obj[i];
      if (item !== null && typeof item === 'object') {
        collectJsonPaths(item, next, acc);
      } else {
        acc.push({ path: next, preview: formatPreview(item) });
      }
    }
    return acc;
  }

  for (const [key, val] of Object.entries(obj)) {
    if (acc.length >= MAX_PATHS) break;
    const next = prefix ? `${prefix}.${key}` : key;
    if (val !== null && typeof val === 'object') {
      collectJsonPaths(val, next, acc);
    } else {
      acc.push({ path: next, preview: formatPreview(val) });
    }
  }

  return acc;
}
