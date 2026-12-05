import { NextRequest, NextResponse } from "next/server";
import { updateCmsDataAsync } from "@/lib/cms/store";
import { sanitizePlainText } from "@/lib/cms/sanitizeRichText";
import type { CmsSuccessStory } from "@/lib/cms/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (body.action === "toggleDefault" && typeof body.defaultId === "string") {
      const updated = await updateCmsDataAsync((current) => {
        const prevHidden = current.hiddenDefaultStoryIds ?? [];
        const exists = prevHidden.includes(body.defaultId);
        const nextHidden = exists
          ? prevHidden.filter((id) => id !== body.defaultId)
          : [...prevHidden, body.defaultId];
        return {
          ...current,
          hiddenDefaultStoryIds: nextHidden,
        };
      });
      return NextResponse.json({
        persisted: true,
        customStories: updated.customStories ?? [],
        hiddenDefaultIds: updated.hiddenDefaultStoryIds ?? [],
      });
    }

    const raw = body.story as Partial<CmsSuccessStory> | undefined;
    if (!raw?.name || !raw?.imageSrc) {
      return NextResponse.json({ error: "Name and image are required." }, { status: 400 });
    }

    const story: CmsSuccessStory = {
      id: raw.id || `story-${Date.now()}`,
      name: sanitizePlainText(raw.name),
      from: sanitizePlainText(raw.from || "Vadodara, Gujarat"),
      visa: sanitizePlainText(raw.visa || "Visa"),
      imageSrc: raw.imageSrc,
      description: raw.description ? sanitizePlainText(raw.description) : undefined,
      createdAt: raw.createdAt || new Date().toISOString(),
    };

    const updated = await updateCmsDataAsync((current) => ({
      ...current,
      customStories: [story, ...(current.customStories ?? [])],
    }));

    return NextResponse.json({
      persisted: true,
      customStories: updated.customStories ?? [],
      hiddenDefaultIds: updated.hiddenDefaultStoryIds ?? [],
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save story." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, patch } = (await request.json()) as {
      id?: string;
      patch?: Partial<CmsSuccessStory>;
    };
    if (!id || !patch) {
      return NextResponse.json({ error: "Missing story ID or patch." }, { status: 400 });
    }

    const updated = await updateCmsDataAsync((current) => ({
      ...current,
      customStories: (current.customStories ?? []).map((item) =>
        item.id === id
          ? {
              ...item,
              ...(patch.name !== undefined ? { name: sanitizePlainText(patch.name) } : {}),
              ...(patch.from !== undefined ? { from: sanitizePlainText(patch.from) } : {}),
              ...(patch.visa !== undefined ? { visa: sanitizePlainText(patch.visa) } : {}),
              ...(patch.description !== undefined
                ? { description: sanitizePlainText(patch.description) }
                : {}),
              ...(patch.imageSrc !== undefined ? { imageSrc: patch.imageSrc } : {}),
            }
          : item
      ),
    }));

    return NextResponse.json({
      persisted: true,
      customStories: updated.customStories ?? [],
      hiddenDefaultIds: updated.hiddenDefaultStoryIds ?? [],
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update story." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = (await request.json()) as { id?: string };
    if (!id) {
      return NextResponse.json({ error: "Missing story ID." }, { status: 400 });
    }

    const updated = await updateCmsDataAsync((current) => ({
      ...current,
      customStories: (current.customStories ?? []).filter((item) => item.id !== id),
    }));

    return NextResponse.json({
      persisted: true,
      customStories: updated.customStories ?? [],
      hiddenDefaultIds: updated.hiddenDefaultStoryIds ?? [],
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete story." },
      { status: 500 }
    );
  }
}
