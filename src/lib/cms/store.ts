import fs from "fs";
import os from "os";
import path from "path";
import { CmsData } from "./types";

const isVercel = Boolean(process.env.VERCEL);

const DATA_DIR = isVercel
  ? path.join(os.tmpdir(), "umang-cms-data")
  : path.join(process.cwd(), "data");
const CMS_FILE = path.join(DATA_DIR, "cms.json");
const UPLOADS_DIR = isVercel
  ? path.join(os.tmpdir(), "umang-cms-uploads")
  : path.join(process.cwd(), "public", "uploads");

function getStorageConfig() {
  const url = (process.env.UMANG_STORAGE_URL || "").trim().replace(/\/+$/, "");
  const token = (process.env.UMANG_STORAGE_TOKEN || "").trim();
  return {
    enabled: Boolean(url && token),
    url,
    token,
  };
}

export function isRemoteStorageConfigured() {
  return getStorageConfig().enabled;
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
  const storage = getStorageConfig();
  if (storage.enabled) {
    try {
      const res = await fetch(`${storage.url}/storage.php?action=read_cms`, {
        headers: { "X-Umang-Token": storage.token },
        cache: "no-store",
      });
      if (res.ok) {
        const parsed = (await res.json()) as Partial<CmsData>;
        return { ...defaultCmsData(), ...parsed };
      }
      console.error("Storage read failed with status:", res.status);
    } catch (error) {
      console.error("Failed to read CMS data from VPS storage:", error);
    }
  }
  return readCmsDataLocal();
}

export async function writeCmsDataAsync(data: CmsData) {
  const payload: CmsData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  const storage = getStorageConfig();
  if (storage.enabled) {
    const res = await fetch(`${storage.url}/storage.php?action=write_cms`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Umang-Token": storage.token,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`VPS storage write failed (${res.status}): ${errText}`);
    }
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
  buffer: Buffer
): Promise<string> {
  const safeName = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, "");
  const storage = getStorageConfig();

  if (storage.enabled) {
    const res = await fetch(`${storage.url}/storage.php?action=upload`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Umang-Token": storage.token,
      },
      body: JSON.stringify({
        filename: safeName,
        contentBase64: buffer.toString("base64"),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`VPS image upload failed (${res.status}): ${errText}`);
    }
    const result = (await res.json()) as { filename?: string };
    const storedName = result.filename || safeName;
    return `/api/public/image?file=${encodeURIComponent(storedName)}`;
  }

  ensureDirs();
  fs.writeFileSync(path.join(UPLOADS_DIR, safeName), buffer);
  return `/uploads/${safeName}`;
}

export async function deleteUploadedImageAsync(urlOrPath: string) {
  const storage = getStorageConfig();
  if (!storage.enabled || !urlOrPath) return;

  let filename = "";
  if (urlOrPath.includes("file=")) {
    try {
      const parsed = new URL(urlOrPath, "https://umangcareer.in");
      filename = parsed.searchParams.get("file") || "";
    } catch {
      return;
    }
  } else if (urlOrPath.startsWith("/uploads/")) {
    filename = path.basename(urlOrPath);
  }

  if (!filename) return;

  try {
    await fetch(`${storage.url}/storage.php?action=delete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Umang-Token": storage.token,
      },
      body: JSON.stringify({ filename }),
    });
  } catch (error) {
    console.error("Failed to delete VPS image:", error);
  }
}
