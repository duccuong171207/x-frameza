'use client';

import * as React from 'react';
import { Maximize2, ZoomIn, ZoomOut, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ViewerMedia {
  type: 'PHOTO' | 'VIDEO';
  title: string;
  fileUrl: string;
  posterUrl?: string | null;
  thumbnailUrl?: string | null;
  width?: number | null;
  height?: number | null;
}

export function MediaViewer({ media }: { media: ViewerMedia }) {
  const [fullscreen, setFullscreen] = React.useState(false);
  const [zoom, setZoom] = React.useState(1);

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setFullscreen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (media.type === 'VIDEO') {
    return (
      <div className="overflow-hidden rounded-xl border bg-black">
        <video
          controls
          playsInline
          preload="metadata"
          poster={media.posterUrl || media.thumbnailUrl || undefined}
          className="aspect-video w-full"
        >
          <source src={media.fileUrl} />
          Your browser does not support the video tag.
        </video>
      </div>
    );
  }

  return (
    <>
      <div className="group relative overflow-hidden rounded-xl border bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={media.fileUrl} alt={media.title} className="max-h-[80vh] w-full object-contain" />
        <div className="absolute right-3 top-3 flex gap-2 opacity-0 transition-opacity group-hover:opacity-100">
          <Button size="icon" variant="secondary" onClick={() => setFullscreen(true)} aria-label="Fullscreen">
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {fullscreen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black">
          <div className="absolute right-4 top-4 z-10 flex gap-2">
            <Button size="icon" variant="secondary" onClick={() => setZoom((z) => Math.min(z + 0.5, 4))} aria-label="Zoom in">
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="secondary" onClick={() => setZoom((z) => Math.max(z - 0.5, 1))} aria-label="Zoom out">
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="secondary" onClick={() => { setFullscreen(false); setZoom(1); }} aria-label="Close">
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="h-full w-full overflow-auto flex items-center justify-center p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={media.fileUrl}
              alt={media.title}
              style={{ transform: `scale(${zoom})` }}
              className="max-h-full max-w-full object-contain transition-transform duration-200"
            />
          </div>
        </div>
      )}
    </>
  );
}
