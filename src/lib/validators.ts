import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const commentSchema = z.object({
  body: z.string().min(1).max(2000),
  mediaId: z.string().min(1),
  parentId: z.string().optional().nullable(),
});

export const mediaCreateSchema = z.object({
  type: z.enum(['PHOTO', 'VIDEO']),
  title: z.string().min(1).max(140),
  description: z.string().max(5000).optional().nullable(),
  fileUrl: z.string().min(1),
  thumbnailUrl: z.string().optional().nullable(),
  posterUrl: z.string().optional().nullable(),
  width: z.number().int().optional().nullable(),
  height: z.number().int().optional().nullable(),
  durationSec: z.number().int().optional().nullable(),
  sizeBytes: z.number().int().optional(),
  mimeType: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).optional(),
  tags: z.array(z.string()).max(15).optional(),
});

export const mediaUpdateSchema = z.object({
  title: z.string().min(1).max(140).optional(),
  description: z.string().max(5000).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).optional(),
  tags: z.array(z.string()).max(15).optional(),
});

export const profileUpdateSchema = z.object({
  displayName: z.string().min(1).max(80).optional(),
  bio: z.string().max(500).optional().nullable(),
  location: z.string().max(120).optional().nullable(),
  website: z.string().max(200).optional().nullable(),
  avatarUrl: z.string().optional().nullable(),
  coverUrl: z.string().optional().nullable(),
});

export const collectionSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional().nullable(),
  isPublic: z.boolean().optional(),
});

export const collectionItemSchema = z.object({
  mediaId: z.string().min(1),
});

// ---- Admin ----
export const adminUserCreateSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(30).regex(/^[a-z0-9_]+$/i, 'Alphanumeric and underscore only'),
  displayName: z.string().min(1).max(80),
  password: z.string().min(8).max(100),
  role: z.enum(['USER', 'ADMIN']).optional(),
  bio: z.string().max(500).optional().nullable(),
});

export const adminUserUpdateSchema = z.object({
  displayName: z.string().min(1).max(80).optional(),
  role: z.enum(['USER', 'ADMIN']).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  bio: z.string().max(500).optional().nullable(),
});

export const adminResetPasswordSchema = z.object({
  password: z.string().min(8).max(100),
});

export const categorySchema = z.object({
  name: z.string().min(1).max(60),
  description: z.string().max(300).optional().nullable(),
});

export const tagSchema = z.object({
  name: z.string().min(1).max(40),
});

export const settingsSchema = z.record(z.string(), z.string());
