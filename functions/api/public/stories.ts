interface KvNamespaceLike {
  get: (key: string) => Promise<string | null>;
}

interface CfContext {
  env: {
    UMANG_KV?: KvNamespaceLike;
  };
}

const KV_KEY = "gallery_stories_v1";

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

export async function onRequestGet(context: CfContext) {
  const kv = context.env.UMANG_KV;
  if (!kv) {
    return json({ persisted: false, customStories: [], hiddenDefaultIds: [] });
  }

  try {
    const raw = await kv.get(KV_KEY);
    if (!raw) {
      return json({ persisted: true, customStories: [], hiddenDefaultIds: [] });
    }
    const parsed = JSON.parse(raw) as {
      customStories?: unknown[];
      hiddenDefaultIds?: string[];
    };
    return json({
      persisted: true,
      customStories: Array.isArray(parsed.customStories) ? parsed.customStories : [],
      hiddenDefaultIds: Array.isArray(parsed.hiddenDefaultIds) ? parsed.hiddenDefaultIds : [],
    });
  } catch {
    return json({ persisted: false, customStories: [], hiddenDefaultIds: [] });
  }
}
