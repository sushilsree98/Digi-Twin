import type { HttpMethod } from '@digi-twin/shared';

const PRIVATE_RANGES = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^::1$/,
  /^localhost$/i,
  /^0\.0\.0\.0/,
];

export function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    if (process.env.PROXY_ALLOW_PRIVATE_HOSTS === 'true') return true;
    const hostname = parsed.hostname;
    return !PRIVATE_RANGES.some((re) => re.test(hostname));
  } catch {
    return false;
  }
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

export interface FetchExternalApiInput {
  endpoint: string;
  method: HttpMethod;
  headers?: Record<string, string>;
  responsePath?: string;
}

export interface FetchExternalApiResult {
  body: unknown;
  value: unknown;
  fetchedAt: string;
}

export async function fetchExternalApi(
  input: FetchExternalApiInput
): Promise<FetchExternalApiResult> {
  const { endpoint, method, headers = {}, responsePath = '' } = input;

  if (!isSafeUrl(endpoint)) {
    throw new ProxyError('Invalid or disallowed API endpoint URL', 400);
  }

  const response = await fetch(endpoint, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    signal: AbortSignal.timeout(10000),
  });

  const contentType = response.headers.get('content-type') || '';
  let body: unknown;

  if (contentType.includes('application/json')) {
    body = await response.json();
  } else {
    body = await response.text();
  }

  const value = responsePath ? getNestedValue(body, responsePath) : body;

  return {
    body,
    value,
    fetchedAt: new Date().toISOString(),
  };
}

export class ProxyError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = 'ProxyError';
  }
}

export function handleProxyError(err: unknown): { status: number; message: string } | null {
  if (err instanceof ProxyError) {
    return { status: err.statusCode, message: err.message };
  }
  if (err instanceof Error && err.name === 'TimeoutError') {
    return { status: 504, message: 'External API request timed out' };
  }
  return null;
}
