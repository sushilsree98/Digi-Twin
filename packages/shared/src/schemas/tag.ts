import { z } from 'zod';

export const DataTypeEnum = z.enum(['STATIC', 'API']);
export type DataType = z.infer<typeof DataTypeEnum>;

export const DisplayTypeEnum = z.enum(['SINGLE_VALUE', 'MULTI_VALUE', 'CHART']);
export type DisplayType = z.infer<typeof DisplayTypeEnum>;

export const HttpMethodEnum = z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
export type HttpMethod = z.infer<typeof HttpMethodEnum>;

/**
 * A single external API source bound to a tag. A tag may have one (single
 * value / chart) or many (multi-value table / multi-series chart) sources.
 */
export const TagSourceSchema = z.object({
  id: z.string().min(1),
  name: z.string().max(100).optional().default(''),
  endpoint: z
    .string()
    .url('Must be a valid URL')
    .or(z.literal(''))
    .optional()
    .default(''),
  method: HttpMethodEnum.optional().default('GET'),
  headers: z.record(z.string()).optional().default({}),
});
export type TagSource = z.infer<typeof TagSourceSchema>;

/**
 * A resolved field shown in a SINGLE_VALUE or MULTI_VALUE tag. `path` is a
 * dot-notation JSON path resolved against the body of the referenced source.
 */
export const TagFieldSchema = z.object({
  id: z.string().min(1),
  label: z.string().max(100).optional().default(''),
  sourceId: z.string().optional().default(''),
  path: z.string().max(200).optional().default(''),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .default('#6366f1'),
});
export type TagField = z.infer<typeof TagFieldSchema>;

/**
 * One line-chart series. `arrayPath` points to an array within the source
 * body; `valuePath` resolves the numeric Y value within each array item.
 */
export const ChartSeriesSchema = z.object({
  id: z.string().min(1),
  sourceId: z.string().optional().default(''),
  arrayPath: z.string().max(200).optional().default(''),
  valuePath: z.string().max(200).optional().default(''),
  label: z.string().max(100).optional().default(''),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .default('#6366f1'),
});
export type ChartSeries = z.infer<typeof ChartSeriesSchema>;

export const ChartConfigSchema = z.object({
  // Source + array used to derive the shared X-axis labels.
  sourceId: z.string().optional().default(''),
  arrayPath: z.string().max(200).optional().default(''),
  xPath: z.string().max(200).optional().default(''),
  // Optional human-readable axis titles shown in the standalone chart modal.
  xLabel: z.string().max(100).optional().default(''),
  yLabel: z.string().max(100).optional().default(''),
  yFields: z.array(ChartSeriesSchema).optional().default([]),
});
export type ChartConfig = z.infer<typeof ChartConfigSchema>;

export const CreateTagSchema = z.object({
  label: z.string().min(1, 'Label is required').max(100, 'Label too long'),
  positionX: z.number(),
  positionY: z.number(),
  positionZ: z.number(),
  dataType: DataTypeEnum.default('STATIC'),
  staticValue: z.string().max(1000).optional().default(''),
  // Legacy single-source fields, retained for backward compatibility and as
  // the canonical store for the first source's primary path.
  apiEndpoint: z
    .string()
    .url('Must be a valid URL')
    .optional()
    .or(z.literal(''))
    .default(''),
  apiMethod: HttpMethodEnum.optional().default('GET'),
  apiHeaders: z.record(z.string()).optional().default({}),
  apiResponsePath: z.string().max(200).optional().default(''),
  // Multi-source / display configuration.
  displayType: DisplayTypeEnum.optional().default('SINGLE_VALUE'),
  sources: z.array(TagSourceSchema).optional().default([]),
  fields: z.array(TagFieldSchema).optional().default([]),
  chartConfig: ChartConfigSchema.nullable().optional().default(null),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .default('#6366f1'),
});

export const UpdateTagSchema = CreateTagSchema.partial().omit({
  positionX: true,
  positionY: true,
  positionZ: true,
});

export type CreateTagInput = z.infer<typeof CreateTagSchema>;
export type UpdateTagInput = z.infer<typeof UpdateTagSchema>;

export const TagSchema = z.object({
  id: z.string(),
  modelId: z.string(),
  label: z.string(),
  positionX: z.number(),
  positionY: z.number(),
  positionZ: z.number(),
  dataType: DataTypeEnum,
  staticValue: z.string(),
  apiEndpoint: z.string(),
  apiMethod: HttpMethodEnum,
  apiHeaders: z.record(z.string()),
  apiResponsePath: z.string(),
  displayType: DisplayTypeEnum,
  sources: z.array(TagSourceSchema),
  fields: z.array(TagFieldSchema),
  chartConfig: ChartConfigSchema.nullable(),
  color: z.string(),
  createdAt: z.string().datetime(),
});

export type Tag = z.infer<typeof TagSchema>;

/**
 * Live payload returned by `GET /tags/:id/live`. The server fetches every
 * configured source; the client resolves fields/chart from the raw bodies.
 */
export const TagLiveSourceSchema = z.object({
  id: z.string(),
  body: z.unknown(),
  error: z.string().optional(),
});
export type TagLiveSource = z.infer<typeof TagLiveSourceSchema>;

export const TagLiveSchema = z.object({
  tagId: z.string(),
  sources: z.array(TagLiveSourceSchema),
  fetchedAt: z.string().datetime(),
});
export type TagLive = z.infer<typeof TagLiveSchema>;

export const PreviewApiSchema = z.object({
  apiEndpoint: z.string().url('Must be a valid URL'),
  apiMethod: HttpMethodEnum.optional().default('GET'),
  apiHeaders: z.record(z.string()).optional().default({}),
  apiResponsePath: z.string().max(200).optional().default(''),
});

export type PreviewApiInput = z.infer<typeof PreviewApiSchema>;

export const ApiPreviewResultSchema = z.object({
  body: z.unknown(),
  value: z.unknown(),
  fetchedAt: z.string().datetime(),
});

export type ApiPreviewResult = z.infer<typeof ApiPreviewResultSchema>;
