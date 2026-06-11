'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, Loader2, X, ImageIcon, Film } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { formatBytes } from '@/lib/utils';

const ACCEPT = '.jpg,.jpeg,.png,.webp,.mp4,.webm';
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
const VIDEO_TYPES = ['video/mp4', 'video/webm'];

interface UploadResult {
  type: 'PHOTO' | 'VIDEO';
  fileUrl: string;
  thumbnailUrl?: string | null;
  width?: number | null;
  height?: number | null;
  sizeBytes: number;
  mimeType: string;
}

export function UploadForm({ categories }: { categories: { id: string; name: string }[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [dragOver, setDragOver] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [uploaded, setUploaded] = React.useState<UploadResult | null>(null);

  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [categoryId, setCategoryId] = React.useState('');
  const [tags, setTags] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  function validateAndSet(f: File) {
    const ok = [...IMAGE_TYPES, ...VIDEO_TYPES].includes(f.type);
    if (!ok) {
      toast({ title: 'Unsupported file', description: 'Allowed: JPG, PNG, WEBP, MP4, WEBM.', variant: 'error' });
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setUploaded(null);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''));
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) validateAndSet(f);
  }

  async function doUpload() {
    if (!file) return;
    setUploading(true);
    setProgress(0);

    // XMLHttpRequest gives us upload progress events.
    const result = await new Promise<UploadResult | null>((resolve) => {
      const xhr = new XMLHttpRequest();
      const fd = new FormData();
      fd.append('file', file);
      xhr.open('POST', '/api/upload');
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100));
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve(JSON.parse(xhr.responseText));
        else {
          try { toast({ title: 'Upload failed', description: JSON.parse(xhr.responseText).error, variant: 'error' }); }
          catch { toast({ title: 'Upload failed', variant: 'error' }); }
          resolve(null);
        }
      };
      xhr.onerror = () => { toast({ title: 'Network error', variant: 'error' }); resolve(null); };
      xhr.send(fd);
    });

    setUploading(false);
    if (result) {
      setUploaded(result);
      toast({ title: 'File uploaded', description: 'Add details and publish.', variant: 'success' });
    }
  }

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!uploaded || !title.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: uploaded.type,
          title: title.trim(),
          description: description.trim() || null,
          fileUrl: uploaded.fileUrl,
          thumbnailUrl: uploaded.thumbnailUrl,
          width: uploaded.width,
          height: uploaded.height,
          sizeBytes: uploaded.sizeBytes,
          mimeType: uploaded.mimeType,
          categoryId: categoryId || null,
          tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish');
      toast({ title: 'Published!', variant: 'success' });
      router.push(`/media/${data.slug}`);
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    setFile(null); setPreview(null); setUploaded(null); setProgress(0);
  }

  const isVideo = file && VIDEO_TYPES.includes(file.type);

  return (
    <div className="space-y-6">
      {/* Dropzone */}
      {!file ? (
        <label
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-16 text-center transition-colors ${
            dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
          }`}
        >
          <UploadCloud className="h-12 w-12 text-muted-foreground" />
          <p className="mt-4 font-medium">Drag & drop your file here</p>
          <p className="mt-1 text-sm text-muted-foreground">or click to browse · JPG, PNG, WEBP, MP4, WEBM</p>
          <input
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => e.target.files?.[0] && validateAndSet(e.target.files[0])}
          />
        </label>
      ) : (
        <div className="rounded-xl border p-4">
          <div className="flex items-start gap-4">
            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-muted">
              {isVideo ? (
                <div className="flex h-full items-center justify-center"><Film className="h-8 w-8 text-muted-foreground" /></div>
              ) : preview ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={preview} alt="preview" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-8 w-8 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{file.name}</p>
              <p className="text-sm text-muted-foreground">{formatBytes(file.size)} · {file.type}</p>
              {uploading && (
                <div className="mt-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{progress}%</p>
                </div>
              )}
              <div className="mt-3 flex gap-2">
                {!uploaded && !uploading && <Button size="sm" onClick={doUpload}>Upload file</Button>}
                {uploaded && <span className="text-sm text-green-500">✓ Uploaded</span>}
                <Button size="sm" variant="ghost" onClick={reset} disabled={uploading}><X className="h-4 w-4" /> Remove</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Metadata form */}
      {uploaded && (
        <form onSubmit={publish} className="space-y-4 rounded-xl border p-5">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={140} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="desc">Description</Label>
            <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell the story behind this shot…" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cat">Category</Label>
              <select
                id="cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">None</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input id="tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="sunset, ocean, golden-hour" />
            </div>
          </div>
          <Button type="submit" disabled={saving || !title.trim()} className="w-full">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Publish
          </Button>
        </form>
      )}
    </div>
  );
}
