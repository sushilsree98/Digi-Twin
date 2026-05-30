import { z } from 'zod';
import { TagSchema } from './tag.js';

export const ModelSchema = z.object({
  id: z.string(),
  dashboardId: z.string(),
  name: z.string(),
  filePath: z.string(),
  createdAt: z.string().datetime(),
  tags: z.array(TagSchema).optional(),
});

export type Model = z.infer<typeof ModelSchema>;
