/**
 * Storage abstraction layer for X Frameza.
 *
 * Provides a single `storage` interface with two drivers:
 *  - `local`  : writes to ./public/uploads, served by Next at /uploads/*
 *  - `s3`     : S3-compatible (AWS S3 or MinIO) via @aws-sdk if configured
 *
 * Driver is chosen by STORAGE_DRIVER env var (default: local).
 * The S3 driver is loaded lazily so the dependency is optional for local runs.
 */
import { promises as fs } from 'fs';
import path from 'path';

export interface PutObjectInput {
  key: string; // e.g. "photos/abc.jpg"
  body: Buffer;
  contentType: string;
}

export interface StorageDriver {
  put(input: PutObjectInput): Promise<string>; // returns public URL
  delete(key: string): Promise<void>;
  publicUrl(key: string): string;
}

const UPLOAD_ROOT = path.join(process.cwd(), 'public', 'uploads');
const PUBLIC_PREFIX = '/uploads';

class LocalStorage implements StorageDriver {
  publicUrl(key: string): string {
    return `${PUBLIC_PREFIX}/${key}`.replace(/\/+/g, '/');
  }

  async put({ key, body }: PutObjectInput): Promise<string> {
    const dest = path.join(UPLOAD_ROOT, key);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, body);
    return this.publicUrl(key);
  }

  async delete(key: string): Promise<void> {
    const dest = path.join(UPLOAD_ROOT, key);
    await fs.rm(dest, { force: true });
  }
}

class S3Storage implements StorageDriver {
  private client: any;
  private bucket: string;
  private endpoint?: string;
  private publicBase: string;

  constructor() {
    this.bucket = process.env.S3_BUCKET || 'x-frameza';
    this.endpoint = process.env.S3_ENDPOINT;
    this.publicBase =
      process.env.S3_PUBLIC_URL ||
      (this.endpoint
        ? `${this.endpoint.replace(/\/$/, '')}/${this.bucket}`
        : `https://${this.bucket}.s3.amazonaws.com`);
  }

  private async getClient() {
    if (this.client) return this.client;
    // Lazy import keeps @aws-sdk optional for local-only deployments.
    const { S3Client } = await import('@aws-sdk/client-s3');
    this.client = new S3Client({
      region: process.env.S3_REGION || 'us-east-1',
      endpoint: this.endpoint,
      forcePathStyle: !!this.endpoint, // required for MinIO
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY || '',
        secretAccessKey: process.env.S3_SECRET_KEY || '',
      },
    });
    return this.client;
  }

  publicUrl(key: string): string {
    return `${this.publicBase.replace(/\/$/, '')}/${key}`;
  }

  async put({ key, body, contentType }: PutObjectInput): Promise<string> {
    const client = await this.getClient();
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    await client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        ACL: 'public-read',
      }),
    );
    return this.publicUrl(key);
  }

  async delete(key: string): Promise<void> {
    const client = await this.getClient();
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    await client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }
}

function createStorage(): StorageDriver {
  const driver = (process.env.STORAGE_DRIVER || 'local').toLowerCase();
  if (driver === 's3' || driver === 'minio') return new S3Storage();
  return new LocalStorage();
}

export const storage: StorageDriver = createStorage();
