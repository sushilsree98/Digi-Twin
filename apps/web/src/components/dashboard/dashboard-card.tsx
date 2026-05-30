'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Trash2, Box, Tag, Clock } from 'lucide-react';
import type { Dashboard } from '@digi-twin/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface DashboardWithCounts extends Dashboard {
  _count?: { models: number };
  models?: { _count?: { tags: number } }[];
}

interface Props {
  dashboard: DashboardWithCounts;
  onDelete: (id: string) => Promise<void>;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DashboardCard({ dashboard, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const modelCount = dashboard._count?.models ?? 0;
  const tagCount = dashboard.models?.[0]?._count?.tags ?? 0;

  const handleConfirmDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    setDeleting(true);
    try {
      await onDelete(dashboard.id);
      setOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="group relative flex flex-col rounded-xl border bg-card shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5">
      <Link href={`/dashboard/${dashboard.id}`} className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex h-32 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 sm:h-40">
          <Box className="h-12 w-12 text-primary/40 transition-transform group-hover:scale-110 sm:h-16 sm:w-16" />
        </div>

        <div className="flex flex-1 flex-col gap-2">
          <h3 className="line-clamp-1 font-semibold">{dashboard.name}</h3>
          {dashboard.description && (
            <p className="line-clamp-2 text-sm text-muted-foreground">{dashboard.description}</p>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
            <Badge variant="secondary" className="gap-1 text-xs">
              <Box className="h-3 w-3" />
              {modelCount} {modelCount === 1 ? 'model' : 'models'}
            </Badge>
            {tagCount > 0 && (
              <Badge variant="outline" className="gap-1 text-xs">
                <Tag className="h-3 w-3" />
                {tagCount} {tagCount === 1 ? 'tag' : 'tags'}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            {formatDate(dashboard.createdAt)}
          </div>
        </div>
      </Link>

      <div className="absolute right-2 top-2">
        <AlertDialog open={open} onOpenChange={setOpen}>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
            >
              <Trash2 className="h-4 w-4 text-muted-foreground" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete dashboard?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete &quot;{dashboard.name}&quot; and all its models and
                tags. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
