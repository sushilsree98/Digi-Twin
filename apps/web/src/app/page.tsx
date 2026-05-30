'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Box, Search } from 'lucide-react';
import type { Dashboard } from '@digi-twin/shared';
import { dashboardApi, ApiError } from '@/lib/api';
import { AuthGuard } from '@/components/auth-guard';
import { Navbar } from '@/components/navbar';
import { DashboardCard } from '@/components/dashboard/dashboard-card';
import { CreateDashboardDialog } from '@/components/dashboard/create-dashboard-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';

type DashboardWithCounts = Dashboard & {
  _count?: { models: number };
  models?: { _count?: { tags: number } }[];
};

function DashboardSkeleton() {
  return (
    <div className="rounded-xl border bg-card p-5">
      <Skeleton className="mb-3 h-32 w-full sm:h-40" />
      <Skeleton className="mb-2 h-5 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <div className="mt-3 flex gap-2">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-12 rounded-full" />
      </div>
    </div>
  );
}

function EmptyState({ onCreateClick }: { onCreateClick: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <Box className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="mb-1 text-lg font-semibold">No dashboards yet</h3>
      <p className="mb-6 max-w-xs text-sm text-muted-foreground">
        Create your first dashboard to start uploading 3D models and tagging attributes.
      </p>
      <Button onClick={onCreateClick} className="gap-2">
        <Plus className="h-4 w-4" />
        Create Dashboard
      </Button>
    </div>
  );
}

export default function HomePage() {
  const [dashboards, setDashboards] = useState<DashboardWithCounts[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const mountFetchRan = useRef(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await dashboardApi.list();
      setDashboards(data as DashboardWithCounts[]);
    } catch {
      toast({ title: 'Error', description: 'Failed to load dashboards', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mountFetchRan.current) return;
    mountFetchRan.current = true;
    void load();
  }, [load]);

  const handleCreated = (dashboard: Dashboard) => {
    setDashboards((prev) => [dashboard as DashboardWithCounts, ...prev]);
  };

  const handleDelete = async (id: string) => {
    try {
      await dashboardApi.delete(id);
      setDashboards((prev) => prev.filter((d) => d.id !== id));
      toast({ title: 'Deleted', description: 'Dashboard removed' });
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof ApiError ? err.message : 'Failed to delete dashboard',
        variant: 'destructive',
      });
      throw err;
    }
  };

  const filtered = dashboards.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AuthGuard>
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">Dashboards</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {dashboards.length} {dashboards.length === 1 ? 'dashboard' : 'dashboards'} total
              </p>
            </div>
            <Button onClick={() => setCreateOpen(true)} className="gap-2 sm:shrink-0">
              <Plus className="h-4 w-4" />
              New Dashboard
            </Button>
          </div>

          {!isLoading && dashboards.length > 0 && (
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search dashboards…"
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <DashboardSkeleton key={i} />
              ))}
            </div>
          ) : filtered.length === 0 && dashboards.length === 0 ? (
            <EmptyState onCreateClick={() => setCreateOpen(true)} />
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              No dashboards match &quot;{search}&quot;
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((d) => (
                <DashboardCard key={d.id} dashboard={d} onDelete={handleDelete} />
              ))}
            </div>
          )}
        </main>

        <CreateDashboardDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          onCreated={handleCreated}
        />
      </div>
    </AuthGuard>
  );
}
