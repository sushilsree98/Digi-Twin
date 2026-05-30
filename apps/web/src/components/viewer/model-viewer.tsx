'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Canvas, type ThreeEvent, useThree } from '@react-three/fiber';
import { OrbitControls, Bounds, Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { Tag } from '@digi-twin/shared';
import {
  useTagLiveData,
  resolveSingleValue,
  formatDisplayValue,
} from '@/lib/tag-live';
import { LiveTagCard } from '@/components/viewer/live-tag-card';

interface TagMarkerProps {
  tag: Tag;
  isSelected: boolean;
  isOpen: boolean;
  onSelect: (tag: Tag) => void;
}

function TagMarker({ tag, isSelected, isOpen, onSelect }: TagMarkerProps) {
  const isApi = tag.dataType === 'API';
  // Fetch live data for single-value API tags (inline preview) and for any API
  // tag while its card is open. Static tags never fetch.
  const enabled = isApi && (tag.displayType === 'SINGLE_VALUE' || isOpen);
  const { data, isLoading, error, refresh } = useTagLiveData(tag.id, enabled);

  const inlineValue =
    isApi && tag.displayType === 'SINGLE_VALUE' && data
      ? formatDisplayValue(resolveSingleValue(tag, data))
      : null;

  const handleSelect = useCallback(
    (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onSelect(tag);
    },
    [onSelect, tag]
  );

  return (
    <group position={[tag.positionX, tag.positionY, tag.positionZ]}>
      <mesh onClick={handleSelect}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshBasicMaterial color={tag.color} />
      </mesh>
      <Html
        center
        distanceFactor={isOpen ? 8 : 6}
        style={{ pointerEvents: 'auto' }}
        zIndexRange={[isOpen ? 30 : 10, 0]}
      >
        {isOpen ? (
          <LiveTagCard
            tag={tag}
            data={data}
            isLoading={isLoading}
            error={error}
            onRefresh={refresh}
            onClose={() => onSelect(tag)}
          />
        ) : (
          <div
            role="button"
            tabIndex={0}
            className={`
              cursor-pointer select-none whitespace-nowrap rounded-full px-2 py-0.5
              text-xs font-medium shadow-md transition-all duration-150
              ${isSelected ? 'scale-110' : 'scale-100'}
            `}
            style={{
              backgroundColor: tag.color,
              color: '#fff',
              outline: isSelected ? `2px solid white` : 'none',
              outlineOffset: '1px',
            }}
            onClick={handleSelect}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelect(e);
              }
            }}
          >
            {tag.label}
            {inlineValue !== null && (
              <span className="ml-1 font-semibold opacity-90">{inlineValue}</span>
            )}
          </div>
        )}
      </Html>
    </group>
  );
}

interface GltfModelProps {
  url: string;
  tags: Tag[];
  selectedTagId: string | null;
  openTagId: string | null;
  isTagging: boolean;
  onTagClick: (tag: Tag) => void;
  onSurfaceClick: (point: THREE.Vector3) => void;
}

function GltfModel({
  url,
  tags,
  selectedTagId,
  openTagId,
  isTagging,
  onTagClick,
  onSurfaceClick,
}: GltfModelProps) {
  const { scene } = useGLTF(url);

  // Clone once per scene so the same cached GLB can be displayed in multiple
  // viewers without sharing geometry references.
  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  // Free up GPU resources when the component unmounts (route changes, etc.)
  useEffect(() => {
    return () => {
      clonedScene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    };
  }, [clonedScene]);

  const handleMeshClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (!isTagging) return;
      e.stopPropagation();
      onSurfaceClick(e.point.clone());
    },
    [isTagging, onSurfaceClick]
  );

  return (
    <>
      <primitive object={clonedScene} onClick={handleMeshClick} />
      {tags.map((tag) => (
        <TagMarker
          key={tag.id}
          tag={tag}
          isSelected={selectedTagId === tag.id}
          isOpen={openTagId === tag.id}
          onSelect={onTagClick}
        />
      ))}
    </>
  );
}

// Force the renderer to redraw whenever something React-side changes
// (component remounts, tag added, etc.). Required when frameloop="demand".
function Invalidator({ trigger }: { trigger: unknown }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
  }, [trigger, invalidate]);
  return null;
}

interface ModelViewerProps {
  modelUrl: string;
  tags: Tag[];
  selectedTagId: string | null;
  isTagging: boolean;
  onTagClick: (tag: Tag) => void;
  onSurfaceClick: (point: THREE.Vector3) => void;
}

export function ModelViewer({
  modelUrl,
  tags,
  selectedTagId,
  isTagging,
  onTagClick,
  onSurfaceClick,
}: ModelViewerProps) {
  const [contextLost, setContextLost] = useState(false);
  // Which tag's live-preview card is expanded on the model. Clicking a marker
  // toggles its card and notifies the parent (for sidebar selection).
  const [openTagId, setOpenTagId] = useState<string | null>(null);

  const handleMarkerSelect = useCallback(
    (tag: Tag) => {
      // CHART tags open in a standalone modal (handled by the parent), so they
      // never show the inline on-model card.
      const isChart = tag.dataType === 'API' && tag.displayType === 'CHART';
      if (isChart) {
        setOpenTagId(null);
      } else {
        setOpenTagId((prev) => (prev === tag.id ? null : tag.id));
      }
      onTagClick(tag);
    },
    [onTagClick]
  );

  if (contextLost) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#f8fafc] p-6 text-center">
        <p className="text-sm font-medium">3D context was lost</p>
        <p className="max-w-sm text-xs text-muted-foreground">
          The browser closed the WebGL context (usually due to GPU memory pressure or backgrounded tabs).
        </p>
        <button
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary/90"
          onClick={() => window.location.reload()}
        >
          Reload page
        </button>
      </div>
    );
  }

  return (
    <Canvas
      camera={{ position: [5, 5, 5], fov: 45, near: 0.01, far: 5000 }}
      style={{ cursor: isTagging ? 'crosshair' : 'grab' }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        // Reduce memory pressure from auto-generated mipmaps on huge textures
        preserveDrawingBuffer: false,
      }}
      dpr={[1, 1.5]}
      // Render only when something changes; massive GPU savings vs. 60fps loop
      frameloop="demand"
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        canvas.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          console.warn('[ModelViewer] WebGL context lost');
          setContextLost(true);
        });
        canvas.addEventListener('webglcontextrestored', () => {
          console.info('[ModelViewer] WebGL context restored');
          setContextLost(false);
        });
      }}
    >
      <color attach="background" args={['#f8fafc']} />

      {/* Cheap lighting — no Environment HDR, no shadows */}
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 10, 7.5]} intensity={1.0} />
      <directionalLight position={[-5, -3, -5]} intensity={0.3} />

      <Suspense
        fallback={
          <Html center>
            <div className="flex items-center gap-2 rounded-lg bg-background/90 px-4 py-2 text-sm shadow">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              Loading model…
            </div>
          </Html>
        }
      >
        {/* fit + clip = adjust camera + near/far on first load. No `observe`. */}
        <Bounds fit clip margin={1.2}>
          <GltfModel
            url={modelUrl}
            tags={tags}
            selectedTagId={selectedTagId}
            openTagId={openTagId}
            isTagging={isTagging}
            onTagClick={handleMarkerSelect}
            onSurfaceClick={onSurfaceClick}
          />
        </Bounds>
        <Invalidator trigger={`${tags.length}:${openTagId}`} />
      </Suspense>

      <OrbitControls
        makeDefault
        enablePan
        enableZoom
        enableRotate={!isTagging}
        minDistance={0.1}
        maxDistance={500}
        target={[0, 0, 0]}
      />
    </Canvas>
  );
}
