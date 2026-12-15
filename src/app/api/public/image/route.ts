import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getUploadsDir } from "@/lib/cms/store";

export const dynamic = "force-dynamic";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

export async function GET(request: NextRequest) {
  const rawFile = request.nextUrl.searchParams.get("file") || "";
  const safeName = path.basename(rawFile).replace(/[^a-zA-Z0-9._-]/g, "");

  if (!safeName || safeName !== rawFile) {
    return NextResponse.json({ error: "Invalid image filename" }, { status: 400 });
  }

  const ext = path.extname(safeName).toLowerCase();
  const fallbackMime = MIME_BY_EXT[ext] || "application/octet-stream";

  const storageUrl = (process.env.UMANG_STORAGE_URL || "").replace(/\/+$/, "");
  if (storageUrl) {
    try {
      const upstream = await fetch(`${storageUrl}/uploads/${encodeURIComponent(safeName)}`, {
        cache: "force-cache",
      });
      if (upstream.ok) {
        const buffer = await upstream.arrayBuffer();
        const contentType = upstream.headers.get("content-type") || fallbackMime;
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      }
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    } catch {
      return NextResponse.json({ error: "Failed to fetch image from storage server" }, { status: 502 });
    }
  }

  // Local dev fallback when UMANG_STORAGE_URL is not configured
  const localPath = path.join(getUploadsDir(), safeName);
  if (!fs.existsSync(localPath)) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
  const bytes = fs.readFileSync(localPath);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": fallbackMime,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
