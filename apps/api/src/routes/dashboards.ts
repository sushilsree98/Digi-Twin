import { Router } from 'express';
import path from 'node:path';
import { CreateDashboardSchema, UpdateDashboardSchema } from '@digi-twin/shared';
import { prisma } from '../db/client.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadMiddleware } from '../middleware/upload.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const dashboards = await prisma.dashboard.findMany({
      where: { userId: req.userId! },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { models: true } },
        models: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          include: { _count: { select: { tags: true } } },
        },
      },
    });

    res.json({ data: dashboards });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate(CreateDashboardSchema), async (req: AuthRequest, res, next) => {
  try {
    const { name, description } = req.body as { name: string; description: string };

    const dashboard = await prisma.dashboard.create({
      data: { name, description, userId: req.userId! },
      include: { _count: { select: { models: true } } },
    });

    res.status(201).json({ data: dashboard });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const dashboard = await prisma.dashboard.findFirst({
      where: { id, userId: req.userId! },
      include: {
        models: {
          orderBy: { createdAt: 'desc' },
          include: { tags: { orderBy: { createdAt: 'asc' } } },
        },
      },
    });

    if (!dashboard) {
      res.status(404).json({ error: 'Not found', message: 'Dashboard not found' });
      return;
    }

    res.json({ data: dashboard });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate(UpdateDashboardSchema), async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.dashboard.findFirst({
      where: { id, userId: req.userId! },
    });

    if (!existing) {
      res.status(404).json({ error: 'Not found', message: 'Dashboard not found' });
      return;
    }

    const updated = await prisma.dashboard.update({
      where: { id },
      data: req.body,
      include: { _count: { select: { models: true } } },
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.dashboard.findFirst({
      where: { id, userId: req.userId! },
    });

    if (!existing) {
      res.status(404).json({ error: 'Not found', message: 'Dashboard not found' });
      return;
    }

    await prisma.dashboard.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.post(
  '/:id/model',
  uploadMiddleware.single('file'),
  async (req: AuthRequest, res, next) => {
    try {
      const id = req.params.id as string;

      if (!req.file) {
        res.status(400).json({ error: 'Bad request', message: 'No file uploaded' });
        return;
      }

      const dashboard = await prisma.dashboard.findFirst({
        where: { id, userId: req.userId! },
      });

      if (!dashboard) {
        res.status(404).json({ error: 'Not found', message: 'Dashboard not found' });
        return;
      }

      await prisma.model.deleteMany({ where: { dashboardId: id } });

      const modelName =
        (req.body.name as string) ||
        path.basename(req.file.originalname, path.extname(req.file.originalname));

      const model = await prisma.model.create({
        data: {
          dashboardId: id,
          name: modelName,
          filePath: req.file.filename,
        },
        include: { tags: true },
      });

      res.status(201).json({ data: model });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
