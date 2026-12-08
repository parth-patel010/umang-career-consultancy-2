import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, unauthorizedResponse } from "@/lib/cms/auth";
import { revalidateSite } from "@/lib/cms/revalidate";
import { sanitizePlainText } from "@/lib/cms/sanitizeRichText";
import {
  deleteUploadedImageAsync,
  saveUploadedImageAsync,
  updateCmsDataAsync,
} from "@/lib/cms/store";
import type { CmsSuccessStory } from "@/lib/cms/types";

function decodeDataUri(dataUri: string): { buffer: Buffer; contentType: string; ext: string } | null {
  const match = /^data:([^;]+);base64,([\s\S]+)$/.exec(dataUri || "");
  if (!match) return null;
  const contentType = match[1];
  const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
  return {
    buffer: Buffer.from(match[2], "base64"),
    contentType,
    ext,
  };
}

async function resolveStoryImage(storyId: string, imageSrc: string): Promise<string> {
  if (!imageSrc.startsWith("data:")) return imageSrc;
  const decoded = decodeDataUri(imageSrc);
  if (!decoded) return imageSrc;
  const filename = `gallery-${storyId}-${Date.now()}.${decoded.ext}`;
  return saveUploadedImageAsync(filename, decoded.buffer, decoded.contentType);
}

export async function POST(request: NextRequest) {
  if (!(await requireAdmin(request))) {
    return unauthorizedResponse();
  }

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
      revalidateSite(["/gallery", "/success-stories"]);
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

    const storyId = raw.id || `story-${Date.now()}`;
    const storedImageSrc = await resolveStoryImage(storyId, raw.imageSrc);

    const story: CmsSuccessStory = {
      id: storyId,
      name: sanitizePlainText(raw.name),
      from: sanitizePlainText(raw.from || "Vadodara, Gujarat"),
      visa: sanitizePlainText(raw.visa || "Visa"),
      imageSrc: storedImageSrc,
      description: raw.description ? sanitizePlainText(raw.description) : undefined,
      createdAt: raw.createdAt || new Date().toISOString(),
    };

    const updated = await updateCmsDataAsync((current) => ({
      ...current,
      customStories: [story, ...(current.customStories ?? []).filter((s) => s.id !== storyId)],
    }));

    revalidateSite(["/gallery", "/success-stories"]);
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
  if (!(await requireAdmin(request))) {
    return unauthorizedResponse();
  }

  try {
    const { id, patch } = (await request.json()) as {
      id?: string;
      patch?: Partial<CmsSuccessStory>;
    };
    if (!id || !patch) {
      return NextResponse.json({ error: "Missing story ID or patch." }, { status: 400 });
    }

    const nextImageSrc =
      patch.imageSrc && patch.imageSrc.startsWith("data:")
        ? await resolveStoryImage(id, patch.imageSrc)
        : patch.imageSrc;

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
              ...(nextImageSrc !== undefined ? { imageSrc: nextImageSrc } : {}),
            }
          : item
      ),
    }));

    revalidateSite(["/gallery", "/success-stories"]);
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
  if (!(await requireAdmin(request))) {
    return unauthorizedResponse();
  }

  try {
    const { id } = (await request.json()) as { id?: string };
    if (!id) {
      return NextResponse.json({ error: "Missing story ID." }, { status: 400 });
    }

    let removedImage = "";
    const updated = await updateCmsDataAsync((current) => {
      const target = (current.customStories ?? []).find((item) => item.id === id);
      if (target?.imageSrc) removedImage = target.imageSrc;
      return {
        ...current,
        customStories: (current.customStories ?? []).filter((item) => item.id !== id),
      };
    });

    if (removedImage) {
      await deleteUploadedImageAsync(removedImage);
    }

    revalidateSite(["/gallery", "/success-stories"]);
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
