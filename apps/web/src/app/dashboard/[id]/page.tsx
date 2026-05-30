'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import * as THREE from 'three';
import type { Dashboard, Model, Tag, CreateTagInput, UpdateTagInput } from '@digi-twin/shared';
import { dashboardApi, modelApi, tagApi, ApiError } from '@/lib/api';
import { AuthGuard } from '@/components/auth-guard';
import { Navbar } from '@/components/navbar';
import { TagPanel } from '@/components/viewer/tag-panel';
import { TagForm } from '@/components/viewer/tag-form';
import { ChartModal } from '@/components/viewer/chart-modal';
import { UploadModel } from '@/components/viewer/upload-model';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import {
  ArrowLeft,
  Tag as TagIcon,
  MousePointer,
  ChevronDown,
  ChevronUp,
  Box,
} from 'lucide-react';

const ModelViewer = dynamic(
  () => import('@/components/viewer/model-viewer').then((m) => m.ModelViewer),
  { ssr: false }
);

type DashboardWithModels = Dashboard & {
  models: (Model & { tags: Tag[] })[];
};

type Panel = 'tags' | 'form-create' | 'form-edit';

export default function DashboardPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [dashboard, setDashboard] = useState<DashboardWithModels | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeModel, setActiveModel] = useState<(Model & { tags: Tag[] }) | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedTagId, setSelectedTagId] = useState<string | null>(null);
  const [isTagging, setIsTagging] = useState(false);
  const [pendingPoint, setPendingPoint] = useState<THREE.Vector3 | null>(null);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  const [chartTag, setChartTag] = useState<Tag | null>(null);
  const [panel, setPanel] = useState<Panel>('tags');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const mountFetchRan = useRef(false);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await dashboardApi.get(id);
      setDashboard(data);
      const model = data.models[0] ?? null;
      setActiveModel(model);
      setTags(model?.tags ?? []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push('/login');
      } else {
        toast({ title: 'Error', description: 'Failed to load dashboard', variant: 'destructive' });
      }
    } finally {
      setIsLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    mountFetchRan.current = false;
  }, [id]);

  useEffect(() => {
    if (!id || mountFetchRan.current) return;
    mountFetchRan.current = true;
    void loadDashboard();
  }, [id, loadDashboard]);

  const handleModelUploaded = (model: Model & { tags: Tag[] }) => {
    setActiveModel(model);
    setTags(model.tags);
    setIsTagging(false);
    setPendingPoint(null);
    setPanel('tags');
  };

  const handleSurfaceClick = useCallback(
    (point: THREE.Vector3) => {
      if (!isTagging || !activeModel) return;
      setPendingPoint(point);
      setPanel('form-create');
      setEditingTag(null);
    },
    [isTagging, activeModel]
  );

  const handleTagClick = useCallback((tag: Tag) => {
    // Selecting a marker highlights it and expands its live-preview card on the
    // model. Editing is done from the sidebar's edit button.
    setSelectedTagId(tag.id);
    // Charts are large, so they open in a standalone modal instead of an
    // on-model card.
    if (tag.dataType === 'API' && tag.displayType === 'CHART') {
      setChartTag(tag);
    }
  }, []);

  const handleCreateTag = async (data: CreateTagInput) => {
    if (!activeModel || !pendingPoint) return;
    setIsSubmitting(true);
    try {
      const tag = await modelApi.createTag(activeModel.id, {
        ...data,
        positionX: pendingPoint.x,
        positionY: pendingPoint.y,
        positionZ: pendingPoint.z,
      });
      setTags((prev) => [...prev, tag]);
      setPendingPoint(null);
      setPanel('tags');
      setIsTagging(false);
      toast({ title: 'Tag created', description: `"${tag.label}" added to model` });
    } catch (err) {
      toast({ title: 'Error', description: err instanceof ApiError ? err.message : 'Failed to create tag', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateTag = async (data: UpdateTagInput) => {
    if (!editingTag) return;
    setIsSubmitting(true);
    try {
      const updated = await tagApi.update(editingTag.id, data);
      setTags((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setPanel('tags');
      setEditingTag(null);
      toast({ title: 'Tag updated' });
    } catch (err) {
      toast({ title: 'Error', description: err instanceof ApiError ? err.message : 'Failed to update tag', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTag = async () => {
    if (!editingTag) return;
    setIsSubmitting(true);
    try {
      await tagApi.delete(editingTag.id);
      setTags((prev) => prev.filter((t) => t.id !== editingTag.id));
      setSelectedTagId(null);
      setPanel('tags');
      setEditingTag(null);
      toast({ title: 'Tag deleted' });
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof ApiError ? err.message : 'Failed to delete tag',
        variant: 'destructive',
      });
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelForm = () => {
    setPendingPoint(null);
    setEditingTag(null);
    setPanel('tags');
  };

  const toggleTagging = () => {
    setIsTagging((v) => !v);
    if (!isTagging) {
      setPendingPoint(null);
      setPanel('tags');
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-b p-4">
        {isLoading ? (
          <Skeleton className="h-5 w-32" />
        ) : (
          <div>
            <h2 className="line-clamp-1 font-semibold">{dashboard?.name}</h2>
            {dashboard?.description && (
              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                {dashboard.description}
              </p>
            )}
          </div>
        )}
      </div>

      {activeModel && (
        <div className="border-b p-3">
          <Button
            variant={isTagging ? 'default' : 'outline'}
            size="sm"
            className="w-full gap-2"
            onClick={toggleTagging}
          >
            {isTagging ? (
              <>
                <MousePointer className="h-4 w-4" />
                Click model to place tag
              </>
            ) : (
              <>
                <TagIcon className="h-4 w-4" />
                Enable tag mode
              </>
            )}
          </Button>
          {isTagging && (
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Click any surface point on the model
            </p>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3">
        {panel === 'tags' && (
          <>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Tags
              </span>
              <Badge variant="secondary" className="text-xs">
                {tags.length}
              </Badge>
            </div>
            <TagPanel
              tags={tags}
              selectedTagId={selectedTagId}
              onTagSelect={(tag) => {
                setSelectedTagId(tag.id);
              }}
              onTagEdit={(tag) => {
                setEditingTag(tag);
                setSelectedTagId(tag.id);
                setPanel('form-edit');
              }}
            />
          </>
        )}

        {panel === 'form-create' && pendingPoint && (
          <TagForm
            mode="create"
            positionX={pendingPoint.x}
            positionY={pendingPoint.y}
            positionZ={pendingPoint.z}
            onSubmit={handleCreateTag}
            onCancel={handleCancelForm}
            isSubmitting={isSubmitting}
          />
        )}

        {panel === 'form-edit' && editingTag && (
          <TagForm
            mode="edit"
            tag={editingTag}
            onSubmit={handleUpdateTag}
            onCancel={handleCancelForm}
            onDelete={handleDeleteTag}
            isSubmitting={isSubmitting}
          />
        )}
      </div>
    </div>
  );

  return (
    <AuthGuard>
      <div className="flex h-screen flex-col overflow-hidden bg-background">
        <Navbar />

        <div className="flex flex-1 overflow-hidden">
          <aside className="hidden w-72 shrink-0 border-r lg:flex lg:flex-col">
            {sidebarContent}
          </aside>

          <main className="relative flex flex-1 flex-col overflow-hidden">
            <div className="flex h-10 shrink-0 items-center justify-between border-b px-3">
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => router.push('/')}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Dashboards
              </Button>

              {activeModel && (
                <div className="flex items-center gap-2">
                  <Box className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">{activeModel.name}</span>
                </div>
              )}

              <Button
                variant="ghost"
                size="sm"
                className="gap-1 text-xs lg:hidden"
                onClick={() => setIsMobileSidebarOpen((v) => !v)}
              >
                Tags
                <Badge variant="secondary" className="text-[10px]">{tags.length}</Badge>
                {isMobileSidebarOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
              </Button>
            </div>

            {isMobileSidebarOpen && (
              <div className="h-64 shrink-0 overflow-y-auto border-b bg-background lg:hidden">
                {sidebarContent}
              </div>
            )}

            <div className="flex-1 bg-gradient-to-b from-muted/20 to-muted/5">
              {isLoading ? (
                <div className="flex h-full items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : !activeModel ? (
                <div className="flex h-full items-center justify-center p-6">
                  <div className="w-full max-w-md">
                    <UploadModel
                      dashboardId={id}
                      onUploaded={handleModelUploaded}
                    />
                  </div>
                </div>
              ) : (
                <ModelViewer
                  modelUrl={modelApi.fileUrl(activeModel.id)}
                  tags={tags}
                  selectedTagId={selectedTagId}
                  isTagging={isTagging}
                  onTagClick={handleTagClick}
                  onSurfaceClick={handleSurfaceClick}
                />
              )}
            </div>
          </main>
        </div>
      </div>

      <ChartModal
        tag={chartTag}
        open={!!chartTag}
        onOpenChange={(o) => {
          if (!o) setChartTag(null);
        }}
      />
    </AuthGuard>
  );
}
