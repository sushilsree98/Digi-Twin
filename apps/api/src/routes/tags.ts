import { Router } from 'express';
import { UpdateTagSchema, PreviewApiSchema, type HttpMethod } from '@digi-twin/shared';
import { prisma } from '../db/client.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { fetchExternalApi, handleProxyError } from '../lib/api-proxy.js';

const router = Router();

router.use(requireAuth);

router.post('/preview', validate(PreviewApiSchema), async (req: AuthRequest, res, next) => {
  try {
    const { apiEndpoint, apiMethod, apiHeaders, apiResponsePath } = req.body;

    const result = await fetchExternalApi({
      endpoint: apiEndpoint,
      method: apiMethod,
      headers: apiHeaders,
      responsePath: apiResponsePath,
    });

    res.json({ data: result });
  } catch (err) {
    const proxyErr = handleProxyError(err);
    if (proxyErr) {
      res.status(proxyErr.status).json({ error: 'Proxy error', message: proxyErr.message });
      return;
    }
    next(err);
  }
});

router.patch('/:id', validate(UpdateTagSchema), async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const tag = await prisma.tag.findFirst({
      where: {
        id,
        model: { dashboard: { userId: req.userId! } },
      },
    });

    if (!tag) {
      res.status(404).json({ error: 'Not found', message: 'Tag not found' });
      return;
    }

    const updated = await prisma.tag.update({
      where: { id },
      data: req.body,
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const tag = await prisma.tag.findFirst({
      where: {
        id,
        model: { dashboard: { userId: req.userId! } },
      },
    });

    if (!tag) {
      res.status(404).json({ error: 'Not found', message: 'Tag not found' });
      return;
    }

    await prisma.tag.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

interface EffectiveSource {
  id: string;
  endpoint: string;
  method: HttpMethod;
  headers: Record<string, string>;
}

/**
 * Resolve the list of API sources to fetch for a tag. Prefers the new
 * multi-source `sources` config and falls back to the legacy single-endpoint
 * columns so tags created before the multi-source migration still work.
 */
function resolveEffectiveSources(tag: {
  id: string;
  sources: unknown;
  apiEndpoint: string;
  apiMethod: string;
  apiHeaders: unknown;
}): EffectiveSource[] {
  const raw = Array.isArray(tag.sources) ? (tag.sources as Record<string, unknown>[]) : [];
  const fromConfig = raw
    .filter((s) => s && typeof s === 'object' && typeof s.endpoint === 'string' && s.endpoint)
    .map((s) => ({
      id: String(s.id ?? `src-${tag.id}`),
      endpoint: String(s.endpoint),
      method: (typeof s.method === 'string' ? s.method : 'GET') as HttpMethod,
      headers: (s.headers && typeof s.headers === 'object'
        ? (s.headers as Record<string, string>)
        : {}),
    }));

  if (fromConfig.length > 0) return fromConfig;

  if (tag.apiEndpoint) {
    return [
      {
        id: `src-${tag.id}`,
        endpoint: tag.apiEndpoint,
        method: tag.apiMethod as HttpMethod,
        headers: (tag.apiHeaders as Record<string, string>) || {},
      },
    ];
  }

  return [];
}

router.get('/:id/live', async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const tag = await prisma.tag.findFirst({
      where: {
        id,
        model: { dashboard: { userId: req.userId! } },
      },
    });

    if (!tag) {
      res.status(404).json({ error: 'Not found', message: 'Tag not found' });
      return;
    }

    if (tag.dataType !== 'API') {
      res.status(400).json({ error: 'Bad request', message: 'Tag is not an API type' });
      return;
    }

    const effectiveSources = resolveEffectiveSources(tag);

    if (effectiveSources.length === 0) {
      res
        .status(400)
        .json({ error: 'Bad request', message: 'Tag has no configured API endpoint' });
      return;
    }

    // Fetch every source independently so a single failing source does not
    // break the whole tag. The client resolves fields/chart from these bodies.
    const sources = await Promise.all(
      effectiveSources.map(async (source) => {
        try {
          const result = await fetchExternalApi({
            endpoint: source.endpoint,
            method: source.method,
            headers: source.headers,
          });
          return { id: source.id, body: result.body };
        } catch (err) {
          const proxyErr = handleProxyError(err);
          return {
            id: source.id,
            body: null,
            error: proxyErr
              ? proxyErr.message
              : err instanceof Error
                ? err.message
                : 'Failed to fetch source',
          };
        }
      })
    );

    res.json({
      data: {
        tagId: tag.id,
        sources,
        fetchedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
