export interface SuccessStoryItem {
  id: string;
  name: string;
  from: string;
  visa: string;
  imageSrc: string;
  description?: string;
  createdAt?: string;
  isDefault?: boolean;
}

export const DEFAULT_STORIES: SuccessStoryItem[] = [
  {
    id: "default-1",
    name: "Srayan Talukdar",
    from: "Kolkata, West Bengal",
    visa: "France Student Visa",
    imageSrc: "/success-story-1.jpg",
    isDefault: true,
  },
  {
    id: "default-2",
    name: "Mukeshbhai Soni",
    from: "Vadodara, Gujarat",
    visa: "Australia Visitor Visa",
    imageSrc: "/success-story-2.jpg",
    isDefault: true,
  },
  {
    id: "default-3",
    name: "Mohammad Islam",
    from: "Bangladesh",
    visa: "France Student Visa",
    imageSrc: "/success-story-3.jpg",
    isDefault: true,
  },
  {
    id: "default-4",
    name: "Kunal Tayade",
    from: "Vadodara, Gujarat",
    visa: "France Student Visa",
    imageSrc: "/success-story-4.jpg",
    isDefault: true,
  },
  {
    id: "default-5",
    name: "Chandreshbhai & Bhartiben Kansara",
    from: "Vadodara, Gujarat",
    visa: "Canada Visitor Visa",
    imageSrc: "/success-story-5.jpg",
    isDefault: true,
  },
  {
    id: "default-6",
    name: "Jay Pinakin Vyas",
    from: "Vadodara, Gujarat",
    visa: "Canada Visa",
    imageSrc: "/success-story-6.jpg",
    isDefault: true,
  },
  {
    id: "default-7",
    name: "Premkumar Suthar",
    from: "Bangor University, UK • 19-Yr Study Gap",
    visa: "UK Student Visa",
    imageSrc: "/success-story-7.jpg",
    isDefault: true,
  },
  {
    id: "default-8",
    name: "Mrunal Patel",
    from: "Vadodara, Gujarat",
    visa: "UK Student Visa",
    imageSrc: "/success-story-8.jpg",
    isDefault: true,
  },
  {
    id: "default-9",
    name: "Devika Shah",
    from: "IPSA University • Aerospace Engineering",
    visa: "France Student Visa",
    imageSrc: "/success-story-9.jpg",
    isDefault: true,
  },
];

const CUSTOM_STORIES_KEY = "umang_gallery_custom_stories_v1";
const HIDDEN_DEFAULTS_KEY = "umang_gallery_hidden_defaults_v1";
export const STORIES_UPDATED_EVENT = "umang:stories-updated";

export interface GalleryState {
  customStories: SuccessStoryItem[];
  hiddenDefaultIds: string[];
  allStories: SuccessStoryItem[];
  storageMode: "server" | "local";
}

function readLocalCustomStories(): SuccessStoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_STORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readLocalHiddenDefaults(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HIDDEN_DEFAULTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalState(customStories: SuccessStoryItem[], hiddenDefaultIds: string[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(CUSTOM_STORIES_KEY, JSON.stringify(customStories));
  localStorage.setItem(HIDDEN_DEFAULTS_KEY, JSON.stringify(hiddenDefaultIds));
  window.dispatchEvent(new CustomEvent(STORIES_UPDATED_EVENT));
}

function mergeStories(
  customStories: SuccessStoryItem[],
  hiddenDefaultIds: string[]
): SuccessStoryItem[] {
  const hiddenSet = new Set(hiddenDefaultIds);
  const visibleDefaults = DEFAULT_STORIES.filter((s) => !hiddenSet.has(s.id));
  return [...customStories, ...visibleDefaults];
}

export function getInitialGalleryState(): GalleryState {
  const customStories = readLocalCustomStories();
  const hiddenDefaultIds = readLocalHiddenDefaults();
  return {
    customStories,
    hiddenDefaultIds,
    allStories: mergeStories(customStories, hiddenDefaultIds),
    storageMode: "local",
  };
}

export async function loadGalleryState(): Promise<GalleryState> {
  const localCustom = readLocalCustomStories();
  const localHidden = readLocalHiddenDefaults();

  if (typeof window === "undefined") {
    return {
      customStories: [],
      hiddenDefaultIds: [],
      allStories: DEFAULT_STORIES,
      storageMode: "local",
    };
  }

  try {
    const res = await fetch("/api/public/stories", { cache: "no-store" });
    const contentType = res.headers.get("content-type") || "";
    if (res.ok && contentType.includes("application/json")) {
      const data = (await res.json()) as {
        persisted?: boolean;
        customStories?: SuccessStoryItem[];
        hiddenDefaultIds?: string[];
      };
      if (data.persisted) {
        const serverCustom = Array.isArray(data.customStories) ? data.customStories : [];
        const serverHidden = Array.isArray(data.hiddenDefaultIds) ? data.hiddenDefaultIds : [];
        localStorage.setItem(CUSTOM_STORIES_KEY, JSON.stringify(serverCustom));
        localStorage.setItem(HIDDEN_DEFAULTS_KEY, JSON.stringify(serverHidden));
        return {
          customStories: serverCustom,
          hiddenDefaultIds: serverHidden,
          allStories: mergeStories(serverCustom, serverHidden),
          storageMode: "server",
        };
      }
    }
  } catch {
    // Graceful fallback to local storage
  }

  return {
    customStories: localCustom,
    hiddenDefaultIds: localHidden,
    allStories: mergeStories(localCustom, localHidden),
    storageMode: "local",
  };
}

export async function addGalleryStory(
  input: Omit<SuccessStoryItem, "id" | "createdAt" | "isDefault">
): Promise<{ state: GalleryState; persistedToServer: boolean }> {
  const story: SuccessStoryItem = {
    ...input,
    id: `story-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    isDefault: false,
  };

  let persistedToServer = false;
  try {
    const res = await fetch("/api/admin/stories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add", story }),
    });
    const contentType = res.headers.get("content-type") || "";
    if (res.ok && contentType.includes("application/json")) {
      const data = await res.json();
      if (data.persisted) {
        persistedToServer = true;
        const serverCustom = Array.isArray(data.customStories) ? data.customStories : [story];
        const serverHidden = Array.isArray(data.hiddenDefaultIds) ? data.hiddenDefaultIds : [];
        writeLocalState(serverCustom, serverHidden);
        return {
          persistedToServer: true,
          state: {
            customStories: serverCustom,
            hiddenDefaultIds: serverHidden,
            allStories: mergeStories(serverCustom, serverHidden),
            storageMode: "server",
          },
        };
      }
    }
  } catch {
    // fallback to browser storage
  }

  const nextCustom = [story, ...readLocalCustomStories()];
  const hidden = readLocalHiddenDefaults();
  writeLocalState(nextCustom, hidden);
  return {
    persistedToServer,
    state: {
      customStories: nextCustom,
      hiddenDefaultIds: hidden,
      allStories: mergeStories(nextCustom, hidden),
      storageMode: "local",
    },
  };
}

export async function updateGalleryStory(
  id: string,
  patch: Partial<Pick<SuccessStoryItem, "name" | "from" | "visa" | "imageSrc" | "description">>
): Promise<GalleryState> {
  try {
    const res = await fetch("/api/admin/stories", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, patch }),
    });
    const contentType = res.headers.get("content-type") || "";
    if (res.ok && contentType.includes("application/json")) {
      const data = await res.json();
      if (data.persisted) {
        const serverCustom = Array.isArray(data.customStories) ? data.customStories : [];
        const serverHidden = Array.isArray(data.hiddenDefaultIds) ? data.hiddenDefaultIds : [];
        writeLocalState(serverCustom, serverHidden);
        return {
          customStories: serverCustom,
          hiddenDefaultIds: serverHidden,
          allStories: mergeStories(serverCustom, serverHidden),
          storageMode: "server",
        };
      }
    }
  } catch {
    // fallback
  }

  const nextCustom = readLocalCustomStories().map((s) =>
    s.id === id ? { ...s, ...patch } : s
  );
  const hidden = readLocalHiddenDefaults();
  writeLocalState(nextCustom, hidden);
  return {
    customStories: nextCustom,
    hiddenDefaultIds: hidden,
    allStories: mergeStories(nextCustom, hidden),
    storageMode: "local",
  };
}

export async function deleteGalleryStory(id: string): Promise<GalleryState> {
  try {
    const res = await fetch("/api/admin/stories", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const contentType = res.headers.get("content-type") || "";
    if (res.ok && contentType.includes("application/json")) {
      const data = await res.json();
      if (data.persisted) {
        const serverCustom = Array.isArray(data.customStories) ? data.customStories : [];
        const serverHidden = Array.isArray(data.hiddenDefaultIds) ? data.hiddenDefaultIds : [];
        writeLocalState(serverCustom, serverHidden);
        return {
          customStories: serverCustom,
          hiddenDefaultIds: serverHidden,
          allStories: mergeStories(serverCustom, serverHidden),
          storageMode: "server",
        };
      }
    }
  } catch {
    // fallback
  }

  const nextCustom = readLocalCustomStories().filter((s) => s.id !== id);
  const hidden = readLocalHiddenDefaults();
  writeLocalState(nextCustom, hidden);
  return {
    customStories: nextCustom,
    hiddenDefaultIds: hidden,
    allStories: mergeStories(nextCustom, hidden),
    storageMode: "local",
  };
}

export async function toggleDefaultStoryVisibility(defaultId: string): Promise<GalleryState> {
  const currentHidden = readLocalHiddenDefaults();
  const nextHidden = currentHidden.includes(defaultId)
    ? currentHidden.filter((id) => id !== defaultId)
    : [...currentHidden, defaultId];

  try {
    const res = await fetch("/api/admin/stories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggleDefault", defaultId }),
    });
    const contentType = res.headers.get("content-type") || "";
    if (res.ok && contentType.includes("application/json")) {
      const data = await res.json();
      if (data.persisted) {
        const serverCustom = Array.isArray(data.customStories) ? data.customStories : [];
        const serverHidden = Array.isArray(data.hiddenDefaultIds) ? data.hiddenDefaultIds : [];
        writeLocalState(serverCustom, serverHidden);
        return {
          customStories: serverCustom,
          hiddenDefaultIds: serverHidden,
          allStories: mergeStories(serverCustom, serverHidden),
          storageMode: "server",
        };
      }
    }
  } catch {
    // fallback
  }

  const custom = readLocalCustomStories();
  writeLocalState(custom, nextHidden);
  return {
    customStories: custom,
    hiddenDefaultIds: nextHidden,
    allStories: mergeStories(custom, nextHidden),
    storageMode: "local",
  };
}

/**
 * Compresses an uploaded image File into a crisp JPEG data URI (max width 1200px)
 * so it stores cleanly and renders fast without hitting storage limits.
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
