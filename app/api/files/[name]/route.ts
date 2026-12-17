import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { uploadsDir } from "@/lib/storage";

export const runtime = "nodejs";

const MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

/**
 * Serves locally uploaded images in development. Public by design because exported
 * PDF/DOCX renderers fetch these URLs without a browser session cookie.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  const match = /^[a-f0-9-]+\.(png|jpe?g|webp|gif)$/i.exec(name);
  if (!match) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    const buffer = await readFile(path.join(uploadsDir(), name));
    const ext = match[1].toLowerCase();
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": MIME[ext] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
