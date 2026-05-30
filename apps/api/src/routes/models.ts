import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import { CreateTagSchema } from '@digi-twin/shared';
import { prisma } from '../db/client.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { UPLOAD_DIR } from '../middleware/upload.js';

const router = Router();

router.use(requireAuth);

router.get('/:id/file', async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const model = await prisma.model.findFirst({
      where: {
        id,
        dashboard: { userId: req.userId! },
      },
    });

    if (!model) {
      res.status(404).json({ error: 'Not found', message: 'Model not found' });
      return;
    }

    const filePath = path.join(UPLOAD_DIR, model.filePath);

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Not found', message: 'Model file not found on disk' });
      return;
    }

    const ext = path.extname(model.filePath).toLowerCase();
    const contentType = ext === '.glb' ? 'model/gltf-binary' : 'model/gltf+json';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/tags', async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const model = await prisma.model.findFirst({
      where: {
        id,
        dashboard: { userId: req.userId! },
      },
    });

    if (!model) {
      res.status(404).json({ error: 'Not found', message: 'Model not found' });
      return;
    }

    const tags = await prisma.tag.findMany({
      where: { modelId: id },
      orderBy: { createdAt: 'asc' },
    });

    res.json({ data: tags });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/tags', validate(CreateTagSchema), async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const model = await prisma.model.findFirst({
      where: {
        id,
        dashboard: { userId: req.userId! },
      },
    });

    if (!model) {
      res.status(404).json({ error: 'Not found', message: 'Model not found' });
      return;
    }

    const {
      label,
      positionX,
      positionY,
      positionZ,
      dataType,
      staticValue,
      apiEndpoint,
      apiMethod,
      apiHeaders,
      apiResponsePath,
      displayType,
      sources,
      fields,
      chartConfig,
      color,
    } = req.body;

    const tag = await prisma.tag.create({
      data: {
        modelId: id,
        label,
        positionX,
        positionY,
        positionZ,
        dataType,
        staticValue: staticValue || '',
        apiEndpoint: apiEndpoint || '',
        apiMethod: apiMethod || 'GET',
        apiHeaders: apiHeaders || {},
        apiResponsePath: apiResponsePath || '',
        displayType: displayType || 'SINGLE_VALUE',
        sources: sources ?? [],
        fields: fields ?? [],
        chartConfig: chartConfig ?? undefined,
        color: color || '#6366f1',
      },
    });

    res.status(201).json({ data: tag });
  } catch (err) {
    next(err);
  }
});

export default router;
