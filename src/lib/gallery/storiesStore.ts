export interface GalleryFolderItem {
  id: string;
  name: string;
  description?: string;
  coverImage?: string;
  createdAt?: string;
  order?: number;
  isDefault?: boolean;
}

export interface SuccessStoryItem {
  id: string;
  folderId?: string;
  name: string;
  from: string;
  visa: string;
  imageSrc: string;
  description?: string;
  createdAt?: string;
  isDefault?: boolean;
}

export const DEFAULT_FOLDER_VISA_ID = "visa-success-stories";
export const DEFAULT_FOLDER_OPENINGS_ID = "new-openings-throughout-the-world";

export const DEFAULT_FOLDERS: GalleryFolderItem[] = [
  {
    id: DEFAULT_FOLDER_VISA_ID,
    name: "Visa Success Stories",
    description:
      "Real students and families who achieved their visa approvals with Umang Career Consultancy.",
    coverImage: "/success-story-9.jpg",
    order: 0,
    isDefault: true,
  },
  {
    id: DEFAULT_FOLDER_OPENINGS_ID,
    name: "New Openings throughout the world",
    description:
      "Latest international job requirements, seasonal work permits, and global openings.",
    order: 1,
    isDefault: true,
  },
];

export const DEFAULT_STORIES: SuccessStoryItem[] = [
  {
    id: "default-1",
    folderId: DEFAULT_FOLDER_VISA_ID,
    name: "Srayan Talukdar",
    from: "Kolkata, West Bengal",
    visa: "France Student Visa",
    imageSrc: "/success-story-1.jpg",
    isDefault: true,
  },
  {
    id: "default-2",
    folderId: DEFAULT_FOLDER_VISA_ID,
    name: "Mukeshbhai Soni",
    from: "Vadodara, Gujarat",
    visa: "Australia Visitor Visa",
    imageSrc: "/success-story-2.jpg",
    isDefault: true,
  },
  {
    id: "default-3",
    folderId: DEFAULT_FOLDER_VISA_ID,
    name: "Mohammad Islam",
    from: "Bangladesh",
    visa: "France Student Visa",
    imageSrc: "/success-story-3.jpg",
    isDefault: true,
  },
  {
    id: "default-4",
    folderId: DEFAULT_FOLDER_VISA_ID,
    name: "Kunal Tayade",
    from: "Vadodara, Gujarat",
    visa: "France Student Visa",
    imageSrc: "/success-story-4.jpg",
    isDefault: true,
  },
  {
    id: "default-5",
    folderId: DEFAULT_FOLDER_VISA_ID,
    name: "Chandreshbhai & Bhartiben Kansara",
    from: "Vadodara, Gujarat",
    visa: "Canada Visitor Visa",
    imageSrc: "/success-story-5.jpg",
    isDefault: true,
  },
  {
    id: "default-6",
    folderId: DEFAULT_FOLDER_VISA_ID,
    name: "Jay Pinakin Vyas",
    from: "Vadodara, Gujarat",
    visa: "Canada Visa",
    imageSrc: "/success-story-6.jpg",
    isDefault: true,
  },
  {
    id: "default-7",
    folderId: DEFAULT_FOLDER_VISA_ID,
    name: "Premkumar Suthar",
    from: "Bangor University, UK • 19-Yr Study Gap",
    visa: "UK Student Visa",
    imageSrc: "/success-story-7.jpg",
    isDefault: true,
  },
  {
    id: "default-8",
    folderId: DEFAULT_FOLDER_VISA_ID,
    name: "Mrunal Patel",
    from: "Vadodara, Gujarat",
    visa: "UK Student Visa",
    imageSrc: "/success-story-8.jpg",
    isDefault: true,
  },
  {
    id: "default-9",
    folderId: DEFAULT_FOLDER_VISA_ID,
    name: "Devika Shah",
    from: "IPSA University • Aerospace Engineering",
    visa: "France Student Visa",
    imageSrc: "/success-story-9.jpg",
    isDefault: true,
  },
];

const CUSTOM_STORIES_KEY = "umang_gallery_custom_stories_v1";
const HIDDEN_DEFAULTS_KEY = "umang_gallery_hidden_defaults_v1";
const FOLDERS_KEY = "umang_gallery_folders_v1";
const HIDDEN_DEFAULT_FOLDERS_KEY = "umang_gallery_hidden_default_folders_v1";
export const STORIES_UPDATED_EVENT = "umang:stories-updated";

export interface GalleryState {
  storedFolders: GalleryFolderItem[];
  hiddenDefaultFolderIds: string[];
  allFolders: GalleryFolderItem[];
  visibleFolders: GalleryFolderItem[];
  customStories: SuccessStoryItem[];
  hiddenDefaultIds: string[];
  allStories: SuccessStoryItem[];
  storageMode: "server" | "local";
}

export function slugifyFolderId(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || `folder-${Date.now()}`;
}

export function resolveStoryFolderId(
  story: Pick<SuccessStoryItem, "folderId" | "name" | "visa">,
  knownFolderIds?: Set<string>
): string {
  if (story.folderId) {
    if (!knownFolderIds || knownFolderIds.has(story.folderId)) {
      return story.folderId;
    }
  }
  const haystack = `${story.name || ""} ${story.visa || ""}`.toLowerCase();
  if (
    haystack.includes("croatia") ||
    haystack.includes("job requirement") ||
    haystack.includes("urgent requirement") ||
    haystack.includes("work permit") ||
    haystack.includes("opening")
  ) {
    return DEFAULT_FOLDER_OPENINGS_ID;
  }
  return DEFAULT_FOLDER_VISA_ID;
}

export function resolveFolderCover(
  folder: GalleryFolderItem,
  stories: SuccessStoryItem[]
): string | null {
  if (folder.coverImage) return folder.coverImage;
  const folderStories = stories.filter((s) => resolveStoryFolderId(s) === folder.id);
  return folderStories[0]?.imageSrc || null;
}

function readLocalArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalState(
  storedFolders: GalleryFolderItem[],
  hiddenDefaultFolderIds: string[],
  customStories: SuccessStoryItem[],
  hiddenDefaultIds: string[]
) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(storedFolders));
    localStorage.setItem(HIDDEN_DEFAULT_FOLDERS_KEY, JSON.stringify(hiddenDefaultFolderIds));
    localStorage.setItem(CUSTOM_STORIES_KEY, JSON.stringify(customStories));
    localStorage.setItem(HIDDEN_DEFAULTS_KEY, JSON.stringify(hiddenDefaultIds));
  } catch {
    // ignore quota issues in browser cache
  }
  window.dispatchEvent(new CustomEvent(STORIES_UPDATED_EVENT));
}

function mergeFolders(
  storedFolders: GalleryFolderItem[],
  hiddenDefaultFolderIds: string[]
): { allFolders: GalleryFolderItem[]; visibleFolders: GalleryFolderItem[] } {
  const overrideMap = new Map(storedFolders.map((f) => [f.id, f]));
  const defaultIds = new Set(DEFAULT_FOLDERS.map((f) => f.id));
  const hiddenSet = new Set(hiddenDefaultFolderIds);

  const mergedDefaults: GalleryFolderItem[] = DEFAULT_FOLDERS.map((def) => {
    const override = overrideMap.get(def.id);
    if (!override) return def;
    return {
      ...def,
      name: override.name || def.name,
      description: override.description !== undefined ? override.description : def.description,
      coverImage: override.coverImage !== undefined ? override.coverImage : def.coverImage,
      order: override.order !== undefined ? override.order : def.order,
      isDefault: true,
    };
  });

  const customOnly = storedFolders
    .filter((f) => !defaultIds.has(f.id))
    .map((f, idx) => ({
      ...f,
      order: f.order !== undefined ? f.order : DEFAULT_FOLDERS.length + idx,
      isDefault: false,
    }));

  const allFolders = [...mergedDefaults, ...customOnly].sort(
    (a, b) => (a.order ?? 999) - (b.order ?? 999)
  );
  const visibleFolders = allFolders.filter((f) => !(f.isDefault && hiddenSet.has(f.id)));
  return { allFolders, visibleFolders };
}

function mergeStories(
  customStories: SuccessStoryItem[],
  hiddenDefaultIds: string[],
  knownFolderIds?: Set<string>
): SuccessStoryItem[] {
  const hiddenSet = new Set(hiddenDefaultIds);
  const normalizedCustom = customStories.map((s) => ({
    ...s,
    folderId: resolveStoryFolderId(s, knownFolderIds),
    isDefault: false,
  }));
  const visibleDefaults = DEFAULT_STORIES.filter((s) => !hiddenSet.has(s.id));
  return [...normalizedCustom, ...visibleDefaults];
}

function buildState(
  storedFolders: GalleryFolderItem[],
  hiddenDefaultFolderIds: string[],
  customStories: SuccessStoryItem[],
  hiddenDefaultIds: string[],
  storageMode: "server" | "local"
): GalleryState {
  const { allFolders, visibleFolders } = mergeFolders(storedFolders, hiddenDefaultFolderIds);
  const knownIds = new Set(allFolders.map((f) => f.id));
  const normalizedCustom = customStories.map((s) => ({
    ...s,
    folderId: resolveStoryFolderId(s, knownIds),
    isDefault: false,
  }));
  const allStories = mergeStories(normalizedCustom, hiddenDefaultIds, knownIds);
  return {
    storedFolders,
    hiddenDefaultFolderIds,
    allFolders,
    visibleFolders,
    customStories: normalizedCustom,
    hiddenDefaultIds,
    allStories,
    storageMode,
  };
}

export function getDefaultGalleryState(): GalleryState {
  return buildState([], [], [], [], "local");
}

export function buildInitialGalleryFromPayload(payload?: {
  folders?: GalleryFolderItem[];
  hiddenDefaultFolderIds?: string[];
  customStories?: SuccessStoryItem[];
  hiddenDefaultIds?: string[];
}): GalleryState {
  if (!payload) return getDefaultGalleryState();
  return buildState(
    Array.isArray(payload.folders) ? payload.folders : [],
    Array.isArray(payload.hiddenDefaultFolderIds) ? payload.hiddenDefaultFolderIds : [],
    Array.isArray(payload.customStories) ? payload.customStories : [],
    Array.isArray(payload.hiddenDefaultIds) ? payload.hiddenDefaultIds : [],
    "server"
  );
}

export function getInitialGalleryState(): GalleryState {
  const storedFolders = readLocalArray<GalleryFolderItem>(FOLDERS_KEY);
  const hiddenDefaultFolderIds = readLocalArray<string>(HIDDEN_DEFAULT_FOLDERS_KEY);
  const customStories = readLocalArray<SuccessStoryItem>(CUSTOM_STORIES_KEY);
  const hiddenDefaultIds = readLocalArray<string>(HIDDEN_DEFAULTS_KEY);
  return buildState(storedFolders, hiddenDefaultFolderIds, customStories, hiddenDefaultIds, "local");
}

interface StoriesApiResponse {
  persisted?: boolean;
  folders?: GalleryFolderItem[];
  hiddenDefaultFolderIds?: string[];
  customStories?: SuccessStoryItem[];
  hiddenDefaultIds?: string[];
  error?: string;
}

async function requestStoriesApi(path: string, init?: RequestInit): Promise<StoriesApiResponse> {
  const res = await fetch(path, { ...init, cache: "no-store" });
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error("Server API route unavailable.");
  }
  const data = (await res.json()) as StoriesApiResponse;
  if (res.status === 401) {
    throw new Error("Please sign in at Admin Login (/admin/login) to save changes.");
  }
  if (!res.ok) {
    throw new Error(data.error || "Failed to update gallery.");
  }
  return data;
}

function applyServerResponse(data: StoriesApiResponse): GalleryState {
  const serverFolders = Array.isArray(data.folders) ? data.folders : [];
  const serverHiddenFolders = Array.isArray(data.hiddenDefaultFolderIds)
    ? data.hiddenDefaultFolderIds
    : [];
  const serverCustom = Array.isArray(data.customStories) ? data.customStories : [];
  const serverHidden = Array.isArray(data.hiddenDefaultIds) ? data.hiddenDefaultIds : [];
  writeLocalState(serverFolders, serverHiddenFolders, serverCustom, serverHidden);
  return buildState(serverFolders, serverHiddenFolders, serverCustom, serverHidden, "server");
}

export async function loadGalleryState(): Promise<GalleryState> {
  if (typeof window === "undefined") {
    return getDefaultGalleryState();
  }

  try {
    const data = await requestStoriesApi("/api/public/stories", { method: "GET" });
    if (data.persisted) {
      const serverFolders = Array.isArray(data.folders) ? data.folders : [];
      const serverHiddenFolders = Array.isArray(data.hiddenDefaultFolderIds)
        ? data.hiddenDefaultFolderIds
        : [];
      const serverCustom = Array.isArray(data.customStories) ? data.customStories : [];
      const serverHidden = Array.isArray(data.hiddenDefaultIds) ? data.hiddenDefaultIds : [];
      try {
        localStorage.setItem(FOLDERS_KEY, JSON.stringify(serverFolders));
        localStorage.setItem(HIDDEN_DEFAULT_FOLDERS_KEY, JSON.stringify(serverHiddenFolders));
        localStorage.setItem(CUSTOM_STORIES_KEY, JSON.stringify(serverCustom));
        localStorage.setItem(HIDDEN_DEFAULTS_KEY, JSON.stringify(serverHidden));
      } catch {
        // ignore quota issues
      }
      return buildState(serverFolders, serverHiddenFolders, serverCustom, serverHidden, "server");
    }
  } catch {
    // Graceful fallback to local cache if offline
  }

  return getInitialGalleryState();
}

export async function createGalleryFolder(input: {
  name: string;
  description?: string;
  coverImage?: string;
}): Promise<GalleryState> {
  const data = await requestStoriesApi("/api/admin/stories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "createFolder", folder: input }),
  });
  return applyServerResponse(data);
}

export async function updateGalleryFolder(
  id: string,
  patch: Partial<Pick<GalleryFolderItem, "name" | "description" | "coverImage" | "order">>
): Promise<GalleryState> {
  const data = await requestStoriesApi("/api/admin/stories", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target: "folder", id, patch }),
  });
  return applyServerResponse(data);
}

export async function deleteGalleryFolder(id: string): Promise<GalleryState> {
  const data = await requestStoriesApi("/api/admin/stories", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target: "folder", id }),
  });
  return applyServerResponse(data);
}

export async function toggleDefaultFolderVisibility(defaultFolderId: string): Promise<GalleryState> {
  const data = await requestStoriesApi("/api/admin/stories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "toggleDefaultFolder", defaultFolderId }),
  });
  return applyServerResponse(data);
}

export async function addGalleryStory(
  input: Omit<SuccessStoryItem, "id" | "createdAt" | "isDefault">
): Promise<{ state: GalleryState; persistedToServer: boolean }> {
  const story: SuccessStoryItem = {
    ...input,
    folderId: input.folderId || DEFAULT_FOLDER_VISA_ID,
    id: `story-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    isDefault: false,
  };

  const data = await requestStoriesApi("/api/admin/stories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "add", story }),
  });

  return {
    persistedToServer: true,
    state: applyServerResponse(data),
  };
}

export async function updateGalleryStory(
  id: string,
  patch: Partial<
    Pick<SuccessStoryItem, "folderId" | "name" | "from" | "visa" | "imageSrc" | "description">
  >
): Promise<GalleryState> {
  const data = await requestStoriesApi("/api/admin/stories", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, patch }),
  });
  return applyServerResponse(data);
}

export async function deleteGalleryStory(id: string): Promise<GalleryState> {
  const data = await requestStoriesApi("/api/admin/stories", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  return applyServerResponse(data);
}

export async function toggleDefaultStoryVisibility(defaultId: string): Promise<GalleryState> {
  const data = await requestStoriesApi("/api/admin/stories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "toggleDefault", defaultId }),
  });
  return applyServerResponse(data);
}

/**
 * Compresses an uploaded image File into a crisp JPEG data URI (max width 1200px)
 * so it uploads swiftly to image storage and renders cleanly in the gallery.
 */
export async function compressGalleryImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  if (typeof document === "undefined") return dataUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1200;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.86));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
