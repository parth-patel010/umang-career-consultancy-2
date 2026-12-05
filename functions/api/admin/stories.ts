interface KvNamespaceLike {
  get: (key: string) => Promise<string | null>;
  put: (key: string, value: string) => Promise<void>;
}

interface CfContext {
  request: Request;
  env: {
    UMANG_KV?: KvNamespaceLike;
  };
}

interface StoredStory {
  id: string;
  name: string;
  from: string;
  visa: string;
  imageSrc: string;
  description?: string;
  createdAt?: string;
}

interface StoredGallery {
  customStories: StoredStory[];
  hiddenDefaultIds: string[];
}

const KV_KEY = "gallery_stories_v1";

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function readStore(kv: KvNamespaceLike): Promise<StoredGallery> {
  try {
    const raw = await kv.get(KV_KEY);
    if (!raw) return { customStories: [], hiddenDefaultIds: [] };
    const parsed = JSON.parse(raw) as Partial<StoredGallery>;
    return {
      customStories: Array.isArray(parsed.customStories) ? parsed.customStories : [],
      hiddenDefaultIds: Array.isArray(parsed.hiddenDefaultIds) ? parsed.hiddenDefaultIds : [],
    };
  } catch {
    return { customStories: [], hiddenDefaultIds: [] };
  }
}

export async function onRequestPost(context: CfContext) {
  const kv = context.env.UMANG_KV;
  if (!kv) {
    return json({ persisted: false, customStories: [], hiddenDefaultIds: [] });
  }

  try {
    const body = (await context.request.json()) as {
      action?: string;
      defaultId?: string;
      story?: StoredStory;
    };
    const store = await readStore(kv);

    if (body.action === "toggleDefault" && body.defaultId) {
      const exists = store.hiddenDefaultIds.includes(body.defaultId);
      store.hiddenDefaultIds = exists
        ? store.hiddenDefaultIds.filter((id) => id !== body.defaultId)
        : [...store.hiddenDefaultIds, body.defaultId];
      await kv.put(KV_KEY, JSON.stringify(store));
      return json({ persisted: true, ...store });
    }

    if (!body.story?.name || !body.story?.imageSrc) {
      return json({ error: "Name and image are required." }, 400);
    }

    store.customStories = [body.story, ...store.customStories];
    await kv.put(KV_KEY, JSON.stringify(store));
    return json({ persisted: true, ...store });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Failed to save" }, 500);
  }
}

export async function onRequestPut(context: CfContext) {
  const kv = context.env.UMANG_KV;
  if (!kv) {
    return json({ persisted: false, customStories: [], hiddenDefaultIds: [] });
  }

  try {
    const { id, patch } = (await context.request.json()) as {
      id?: string;
      patch?: Partial<StoredStory>;
    };
    if (!id || !patch) return json({ error: "Invalid request" }, 400);
    const store = await readStore(kv);
    store.customStories = store.customStories.map((s) => (s.id === id ? { ...s, ...patch } : s));
    await kv.put(KV_KEY, JSON.stringify(store));
    return json({ persisted: true, ...store });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Failed to update" }, 500);
  }
}

export async function onRequestDelete(context: CfContext) {
  const kv = context.env.UMANG_KV;
  if (!kv) {
    return json({ persisted: false, customStories: [], hiddenDefaultIds: [] });
  }

  try {
    const { id } = (await context.request.json()) as { id?: string };
    if (!id) return json({ error: "Missing ID" }, 400);
    const store = await readStore(kv);
    store.customStories = store.customStories.filter((s) => s.id !== id);
    await kv.put(KV_KEY, JSON.stringify(store));
    return json({ persisted: true, ...store });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Failed to delete" }, 500);
  }
}
