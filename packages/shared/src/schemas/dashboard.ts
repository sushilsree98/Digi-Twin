import { z } from 'zod';

export const CreateDashboardSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  description: z.string().max(500, 'Description too long').optional().default(''),
});

export const UpdateDashboardSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
});

export type CreateDashboardInput = z.infer<typeof CreateDashboardSchema>;
export type UpdateDashboardInput = z.infer<typeof UpdateDashboardSchema>;

export const DashboardSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  previewImagePath: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  _count: z
    .object({
      models: z.number(),
    })
    .optional(),
});

export type Dashboard = z.infer<typeof DashboardSchema>;
