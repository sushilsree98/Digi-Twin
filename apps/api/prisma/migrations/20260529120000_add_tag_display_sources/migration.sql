-- CreateEnum
CREATE TYPE "DisplayType" AS ENUM ('SINGLE_VALUE', 'MULTI_VALUE', 'CHART');

-- AlterTable
ALTER TABLE "tags" ADD COLUMN "displayType" "DisplayType" NOT NULL DEFAULT 'SINGLE_VALUE';
ALTER TABLE "tags" ADD COLUMN "sources" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "tags" ADD COLUMN "fields" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "tags" ADD COLUMN "chartConfig" JSONB;

-- Backfill existing API-backed tags into the new multi-source structure so
-- single-endpoint tags created before this migration keep working.
UPDATE "tags"
SET
  "sources" = jsonb_build_array(
    jsonb_build_object(
      'id', 'src-' || "id",
      'name', 'Source 1',
      'endpoint', "apiEndpoint",
      'method', "apiMethod",
      'headers', "apiHeaders"
    )
  ),
  "fields" = jsonb_build_array(
    jsonb_build_object(
      'id', 'fld-' || "id",
      'label', "label",
      'sourceId', 'src-' || "id",
      'path', "apiResponsePath",
      'color', "color"
    )
  )
WHERE "dataType" = 'API';
