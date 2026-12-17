import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { ApiError } from "@/lib/api";

const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

export const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

export function uploadsDir(): string {
  return path.join(process.cwd(), ".data", "uploads");
}

/**
 * Stores a question image. Uses Vercel Blob when BLOB_READ_WRITE_TOKEN is set
 * (required on Vercel); otherwise writes to .data/uploads and serves via /api/files.
 */
export async function saveImage(file: File): Promise<string> {
  const ext = MIME_TO_EXT[file.type];
  if (!ext) {
    throw new ApiError(415, "Unsupported image format. Use PNG, JPG, WebP or GIF.");
  }
  if (file.size === 0) throw new ApiError(422, "The image file is empty");
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "Images must be 6 MB or smaller");

  const filename = `${crypto.randomUUID()}.${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { put } = await import("@vercel/blob");
      const blob = await put(`questions/${filename}`, file, {
        access: "public",
        token: process.env.BLOB_READ_WRITE_TOKEN,
        contentType: file.type,
      });
      return blob.url;
    } catch (error) {
      console.error("[storage] Vercel Blob upload failed:", error);
      throw new ApiError(502, "Image upload to Vercel Blob failed. Check BLOB_READ_WRITE_TOKEN.");
    }
  }

  if (process.env.VERCEL) {
    throw new ApiError(
      500,
      "Image storage is not configured. Add a Vercel Blob store and set BLOB_READ_WRITE_TOKEN."
    );
  }

  const dir = uploadsDir();
  await mkdir(dir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, filename), buffer);
  return `/api/files/${filename}`;
}
