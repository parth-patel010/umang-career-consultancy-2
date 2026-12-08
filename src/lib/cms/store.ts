import fs from "fs";
import os from "os";
import path from "path";
import { del, list, put } from "@vercel/blob";
import { CmsData } from "./types";

const isVercel = Boolean(process.env.VERCEL);
const hasBlobStore = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

const DATA_DIR = isVercel
  ? path.join(os.tmpdir(), "umang-cms-data")
  : path.join(process.cwd(), "data");
const CMS_FILE = path.join(DATA_DIR, "cms.json");
const UPLOADS_DIR = isVercel
  ? path.join(os.tmpdir(), "umang-cms-uploads")
  : path.join(process.cwd(), "public", "uploads");

const BLOB_CMS_PATH = "cms/cms-data.json";

export function isBlobConfigured() {
  return hasBlobStore;
}

export function defaultCmsData(): CmsData {
  return {
    submissions: [],
    mediaOverrides: {},
    contentOverrides: {},
    customStories: [],
    hiddenDefaultStoryIds: [],
    updatedAt: new Date().toISOString(),
  };
}

function ensureDirs() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
  } catch (error) {
    console.error("Failed to ensure CMS directories:", error);
  }
}

export function getUploadsDir() {
  ensureDirs();
  return UPLOADS_DIR;
}

function readCmsDataLocal(): CmsData {
  try {
    if (!fs.existsSync(CMS_FILE)) {
      return defaultCmsData();
    }
    const raw = fs.readFileSync(CMS_FILE, "utf-8");
    return { ...defaultCmsData(), ...JSON.parse(raw) } as CmsData;
  } catch {
    return defaultCmsData();
  }
}

function writeCmsDataLocal(data: CmsData) {
  try {
    ensureDirs();
    const payload: CmsData = {
      ...data,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(CMS_FILE, JSON.stringify(payload, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to write CMS data:", error);
  }
}

export async function readCmsDataAsync(): Promise<CmsData> {
  if (hasBlobStore) {
    try {
      const { blobs } = await list({ prefix: BLOB_CMS_PATH, limit: 10 });
      const blob = blobs.find((item) => item.pathname === BLOB_CMS_PATH) || blobs[0];
      if (!blob) {
        return readCmsDataLocal();
      }
      const res = await fetch(`${blob.url}?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const parsed = (await res.json()) as Partial<CmsData>;
        return { ...defaultCmsData(), ...parsed };
      }
    } catch (error) {
      console.error("Failed to read CMS data from Vercel Blob:", error);
    }
  }
  return readCmsDataLocal();
}

export async function writeCmsDataAsync(data: CmsData) {
  const payload: CmsData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  if (hasBlobStore) {
    await put(BLOB_CMS_PATH, JSON.stringify(payload, null, 2), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 0,
    });
    return payload;
  }

  writeCmsDataLocal(payload);
  return payload;
}

export async function updateCmsDataAsync(updater: (current: CmsData) => CmsData): Promise<CmsData> {
  const current = await readCmsDataAsync();
  const next = updater(current);
  return writeCmsDataAsync(next);
}

export async function saveUploadedImageAsync(
  filename: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  if (hasBlobStore) {
    const blob = await put(`uploads/${filename}`, buffer, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType,
    });
    return blob.url;
  }

  ensureDirs();
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

export async function deleteUploadedImageAsync(urlOrPath: string) {
  if (!hasBlobStore || !urlOrPath.includes("blob.vercel-storage.com")) {
    return;
  }
  try {
    await del(urlOrPath);
  } catch (error) {
    console.error("Failed to delete blob image:", error);
  }
}
