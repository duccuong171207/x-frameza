import { NextResponse } from 'next/server';
import { requireActiveUser, handle, ApiError } from '@/lib/rbac';
import { storage } from '@/lib/storage';
import { rateLimit } from '@/lib/rate-limit';
import { uniqueSlug } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
const VIDEO_TYPES = ['video/mp4', 'video/webm'];
const MAX_BYTES = Number(process.env.MAX_UPLOAD_MB || 50) * 1024 * 1024;

// POST /api/upload — multipart file; returns { fileUrl, thumbnailUrl, width, height, ... }
export async function POST(req: Request) {
  return handle(async () => {
    const me = await requireActiveUser();
    const rl = rateLimit(`upload:${me.id}`, 40, 60_000);
    if (!rl.ok) return NextResponse.json({ error: 'Too many uploads.' }, { status: 429 });

    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) throw new ApiError(400, 'No file provided.');
    if (file.size > MAX_BYTES) throw new ApiError(413, `File exceeds ${process.env.MAX_UPLOAD_MB || 50}MB limit.`);

    const mime = file.type;
    const isImage = IMAGE_TYPES.includes(mime);
    const isVideo = VIDEO_TYPES.includes(mime);
    if (!isImage && !isVideo) {
      throw new ApiError(415, 'Unsupported file type. Allowed: JPG, PNG, WEBP, MP4, WEBM.');
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = mime.split('/')[1].replace('jpeg', 'jpg');
    const base = uniqueSlug(file.name.replace(/\.[^.]+$/, '') || 'media');
    const folder = isImage ? 'photos' : 'videos';
    const key = `${folder}/${base}.${ext}`;

    let width: number | null = null;
    let height: number | null = null;
    let thumbnailUrl: string | null = null;

    const fileUrl = await storage.put({ key, body: buffer, contentType: mime });

    if (isImage) {
      try {
        // Lazy-load sharp so video-only flows don't require it.
        const sharp = (await import('sharp')).default;
        const img = sharp(buffer);
        const meta = await img.metadata();
        width = meta.width ?? null;
        height = meta.height ?? null;

        const thumbBuf = await sharp(buffer)
          .resize({ width: 800, withoutEnlargement: true })
          .jpeg({ quality: 80 })
          .toBuffer();
        thumbnailUrl = await storage.put({
          key: `photos/thumb-${base}.jpg`,
          body: thumbBuf,
          contentType: 'image/jpeg',
        });
      } catch (e) {
        // If sharp is unavailable, fall back to the original as its own thumbnail.
        console.error('[upload] thumbnail generation failed', e);
        thumbnailUrl = fileUrl;
      }
    }

    return NextResponse.json({
      type: isImage ? 'PHOTO' : 'VIDEO',
      fileUrl,
      thumbnailUrl,
      width,
      height,
      sizeBytes: file.size,
      mimeType: mime,
    });
  });
}
