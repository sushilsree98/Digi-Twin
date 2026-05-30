import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import type { Dashboard, Prisma } from '@prisma/client';
import { prisma } from './client.js';

type DbClient = Prisma.TransactionClient | typeof prisma;
import {
  DEMO_DASHBOARD,
  DEMO_MODEL,
  DEMO_TAGS,
  type DemoChartConfigTemplate,
  type DemoTagTemplate,
} from './demo-template.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SEED_ASSETS_DIR = path.resolve(__dirname, '../../prisma/seed-assets');
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(path.resolve(__dirname, '../..'), 'uploads');

function copySeedModel(): string {
  const sourcePath = path.join(SEED_ASSETS_DIR, DEMO_MODEL.sourceFile);
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Seed model not found: ${sourcePath}`);
  }

  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }

  const filename = `${randomUUID()}.glb`;
  const destPath = path.join(UPLOAD_DIR, filename);
  fs.copyFileSync(sourcePath, destPath);
  return filename;
}

function buildIdMap(template: DemoTagTemplate): Map<string, string> {
  const idMap = new Map<string, string>();
  const assign = (id: string) => {
    if (!id) return id;
    if (!idMap.has(id)) {
      const prefix = id.startsWith('src-')
        ? 'src'
        : id.startsWith('fld-')
          ? 'fld'
          : id.startsWith('ser-')
            ? 'ser'
            : 'id';
      idMap.set(id, `${prefix}-${randomUUID()}`);
    }
    return idMap.get(id)!;
  };

  for (const src of template.sources) assign(src.id);
  for (const fld of template.fields) {
    assign(fld.id);
    assign(fld.sourceId);
  }
  if (template.chartConfig) {
    assign(template.chartConfig.sourceId);
    for (const ser of template.chartConfig.yFields) {
      assign(ser.id);
      assign(ser.sourceId);
    }
  }

  return idMap;
}

function buildTagData(
  template: DemoTagTemplate,
  modelId: string
): Prisma.TagCreateManyInput {
  const idMap = buildIdMap(template);
  const map = (id: string) => (id ? (idMap.get(id) ?? id) : id);

  const sources = template.sources.map((s) => ({
    id: map(s.id),
    name: s.name,
    endpoint: s.endpoint,
    method: s.method,
    headers: s.headers,
  }));

  const fields = template.fields.map((f) => ({
    id: map(f.id),
    label: f.label,
    sourceId: map(f.sourceId),
    path: f.path,
    color: f.color,
  }));

  let chartConfig: DemoChartConfigTemplate | null = null;
  if (template.chartConfig) {
    chartConfig = {
      ...template.chartConfig,
      sourceId: map(template.chartConfig.sourceId),
      yFields: template.chartConfig.yFields.map((y) => ({
        ...y,
        id: map(y.id),
        sourceId: map(y.sourceId),
      })),
    };
  }

  const primarySource = sources[0];

  return {
    modelId,
    label: template.label,
    positionX: template.positionX,
    positionY: template.positionY,
    positionZ: template.positionZ,
    dataType: template.dataType,
    staticValue: template.staticValue,
    apiEndpoint: primarySource?.endpoint ?? template.apiEndpoint,
    apiMethod: primarySource?.method ?? template.apiMethod,
    apiHeaders: (primarySource?.headers ?? template.apiHeaders) as Prisma.InputJsonValue,
    apiResponsePath: template.apiResponsePath,
    displayType: template.displayType,
    sources: sources as Prisma.InputJsonValue,
    fields: fields as Prisma.InputJsonValue,
    chartConfig: chartConfig as unknown as Prisma.InputJsonValue,
    color: template.color,
  };
}

async function clearDashboardContent(db: DbClient, dashboardId: string): Promise<void> {
  const models = await db.model.findMany({ where: { dashboardId }, select: { id: true } });
  const modelIds = models.map((m) => m.id);

  if (modelIds.length > 0) {
    await db.tag.deleteMany({ where: { modelId: { in: modelIds } } });
    await db.model.deleteMany({ where: { dashboardId } });
  }
}

export interface ProvisionDemoOptions {
  dashboardId?: string;
  modelId?: string;
}

async function provisionDemoDashboardWithClient(
  db: DbClient,
  userId: string,
  options?: ProvisionDemoOptions
): Promise<Dashboard> {
  const fixedDashboardId = options?.dashboardId;

  if (fixedDashboardId) {
    await clearDashboardContent(db, fixedDashboardId);
  }

  const filePath = copySeedModel();

  let dash: Dashboard;

  if (fixedDashboardId) {
    dash = await db.dashboard.upsert({
      where: { id: fixedDashboardId },
      update: {
        name: DEMO_DASHBOARD.name,
        description: DEMO_DASHBOARD.description,
        userId,
      },
      create: {
        id: fixedDashboardId,
        name: DEMO_DASHBOARD.name,
        description: DEMO_DASHBOARD.description,
        userId,
      },
    });
  } else {
    dash = await db.dashboard.create({
      data: {
        name: DEMO_DASHBOARD.name,
        description: DEMO_DASHBOARD.description,
        userId,
      },
    });
  }

  const model = await db.model.create({
    data: {
      ...(options?.modelId ? { id: options.modelId } : {}),
      dashboardId: dash.id,
      name: DEMO_MODEL.name,
      filePath,
    },
  });

  await db.tag.createMany({
    data: DEMO_TAGS.map((t) => buildTagData(t, model.id)),
  });

  return dash;
}

export async function provisionDemoDashboard(
  userId: string,
  options?: ProvisionDemoOptions
): Promise<Dashboard> {
  return prisma.$transaction((tx) => provisionDemoDashboardWithClient(tx, userId, options));
}

export async function provisionDemoDashboardInTransaction(
  tx: Prisma.TransactionClient,
  userId: string,
  options?: ProvisionDemoOptions
): Promise<Dashboard> {
  return provisionDemoDashboardWithClient(tx, userId, options);
}
