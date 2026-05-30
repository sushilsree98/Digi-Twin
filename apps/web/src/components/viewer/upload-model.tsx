'use client';

import { useRef, useState } from 'react';
import { Upload, File } from 'lucide-react';
import { dashboardApi, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import type { Model, Tag } from '@digi-twin/shared';

interface Props {
  dashboardId: string;
  onUploaded: (model: Model & { tags: Tag[] }) => void;
}

export function UploadModel({ dashboardId, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['glb', 'gltf'].includes(ext || '')) {
      toast({ title: 'Invalid file', description: 'Only .glb and .gltf files are supported', variant: 'destructive' });
      return;
    }
    setIsUploading(true);
    try {
      const model = await dashboardApi.uploadModel(dashboardId, file);
      toast({ title: 'Model uploaded', description: `"${model.name}" is ready to tag` });
      onUploaded(model);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Upload failed';
      toast({ title: 'Upload failed', description: msg, variant: 'destructive' });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed py-16 text-center transition-colors
        ${isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/30 hover:border-muted-foreground/50'}`}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
      }}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        {isUploading ? (
          <div className="h-7 w-7 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        ) : (
          <Upload className="h-7 w-7 text-muted-foreground" />
        )}
      </div>
      <div>
        <p className="text-sm font-medium">
          {isUploading ? 'Uploading…' : 'Drop your GLTF model here'}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Supports .glb and .gltf — max {process.env.NEXT_PUBLIC_UPLOAD_MAX_MB || 50} MB
        </p>
      </div>
      {!isUploading && (
        <>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => inputRef.current?.click()}
          >
            <File className="h-4 w-4" />
            Choose file
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
        </>
      )}
    </div>
  );
}
