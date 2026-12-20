import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, unauthorizedResponse } from "@/lib/cms/auth";
import { revalidateSite } from "@/lib/cms/revalidate";
import { sanitizePlainText } from "@/lib/cms/sanitizeRichText";
import {
  deleteUploadedImageAsync,
  saveUploadedImageAsync,
  updateCmsDataAsync,
} from "@/lib/cms/store";
import type { CmsData, CmsGalleryFolder, CmsSuccessStory } from "@/lib/cms/types";
import {
  DEFAULT_FOLDER_VISA_ID,
  DEFAULT_FOLDERS,
  resolveStoryFolderId,
  slugifyFolderId,
} from "@/lib/gallery/storiesStore";

function decodeDataUri(
  dataUri: string
): { buffer: Buffer; contentType: string; ext: string } | null {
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

async function resolveUploadedImage(prefix: string, id: string, imageSrc: string): Promise<string> {
  if (!imageSrc.startsWith("data:")) return imageSrc;
  const decoded = decodeDataUri(imageSrc);
  if (!decoded) return imageSrc;
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "item";
  const filename = `${prefix}-${safeId}-${Date.now()}.${decoded.ext}`;
  return saveUploadedImageAsync(filename, decoded.buffer);
}

function responsePayload(updated: CmsData) {
  return NextResponse.json({
    persisted: true,
    folders: updated.galleryFolders ?? [],
    hiddenDefaultFolderIds: updated.hiddenDefaultFolderIds ?? [],
    customStories: updated.customStories ?? [],
    hiddenDefaultIds: updated.hiddenDefaultStoryIds ?? [],
  });
}

const DEFAULT_FOLDER_ID_SET = new Set(DEFAULT_FOLDERS.map((f) => f.id));

export async function POST(request: NextRequest) {
  if (!(await requireAdmin(request))) {
    return unauthorizedResponse();
  }

  try {
    const body = await request.json();

    // 1. Create a new gallery folder
    if (body.action === "createFolder") {
      const rawFolder = body.folder as Partial<CmsGalleryFolder> | undefined;
      const folderName = sanitizePlainText(rawFolder?.name || "");
      if (!folderName) {
        return NextResponse.json({ error: "Folder name is required." }, { status: 400 });
      }

      const baseSlug = slugifyFolderId(folderName);
      const rawCover = rawFolder?.coverImage || "";
      const coverUrl = rawCover
        ? await resolveUploadedImage("folder", baseSlug, rawCover)
        : undefined;

      const updated = await updateCmsDataAsync((current) => {
        const existingFolders = current.galleryFolders ?? [];
        const usedIds = new Set([
          ...DEFAULT_FOLDERS.map((f) => f.id),
          ...existingFolders.map((f) => f.id),
        ]);
        let uniqueId = baseSlug;
        let suffix = 2;
        while (usedIds.has(uniqueId)) {
          uniqueId = `${baseSlug}-${suffix++}`;
        }

        const newFolder: CmsGalleryFolder = {
          id: uniqueId,
          name: folderName,
          description: rawFolder?.description ? sanitizePlainText(rawFolder.description) : undefined,
          coverImage: coverUrl,
          createdAt: new Date().toISOString(),
          order: DEFAULT_FOLDERS.length + existingFolders.length,
          isDefault: false,
        };

        return {
          ...current,
          galleryFolders: [...existingFolders, newFolder],
        };
      });

      revalidateSite(["/gallery", "/success-stories"]);
      return responsePayload(updated);
    }

    // 2. Toggle default folder visibility
    if (body.action === "toggleDefaultFolder" && typeof body.defaultFolderId === "string") {
      const updated = await updateCmsDataAsync((current) => {
        const prevHidden = current.hiddenDefaultFolderIds ?? [];
        const exists = prevHidden.includes(body.defaultFolderId);
        const nextHidden = exists
          ? prevHidden.filter((id) => id !== body.defaultFolderId)
          : [...prevHidden, body.defaultFolderId];
        return {
          ...current,
          hiddenDefaultFolderIds: nextHidden,
        };
      });
      revalidateSite(["/gallery", "/success-stories"]);
      return responsePayload(updated);
    }

    // 3. Toggle built-in story visibility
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
      return responsePayload(updated);
    }

    // 4. Add a new image / story into a folder
    const raw = body.story as Partial<CmsSuccessStory> | undefined;
    if (!raw?.name || !raw?.imageSrc) {
      return NextResponse.json({ error: "Name/title and image are required." }, { status: 400 });
    }

    const storyId = raw.id || `story-${Date.now()}`;
    const storedImageSrc = await resolveUploadedImage("gallery", storyId, raw.imageSrc);
    const cleanName = sanitizePlainText(raw.name);
    const cleanVisa = sanitizePlainText(raw.visa || "");
    const folderId =
      raw.folderId && typeof raw.folderId === "string"
        ? sanitizePlainText(raw.folderId)
        : resolveStoryFolderId({ name: cleanName, visa: cleanVisa });

    const story: CmsSuccessStory = {
      id: storyId,
      folderId,
      name: cleanName,
      from: sanitizePlainText(raw.from || ""),
      visa: cleanVisa,
      imageSrc: storedImageSrc,
      description: raw.description ? sanitizePlainText(raw.description) : undefined,
      createdAt: raw.createdAt || new Date().toISOString(),
    };

    const updated = await updateCmsDataAsync((current) => ({
      ...current,
      customStories: [story, ...(current.customStories ?? []).filter((s) => s.id !== storyId)],
    }));

    revalidateSite(["/gallery", "/success-stories"]);
    return responsePayload(updated);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save gallery item." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  if (!(await requireAdmin(request))) {
    return unauthorizedResponse();
  }

  try {
    const body = (await request.json()) as {
      target?: "folder" | "story";
      id?: string;
      patch?: Partial<CmsSuccessStory> & Partial<CmsGalleryFolder>;
    };

    const { id, patch } = body;
    if (!id || !patch) {
      return NextResponse.json({ error: "Missing ID or patch payload." }, { status: 400 });
    }

    // Update a folder (custom or default override)
    if (body.target === "folder") {
      const nextCoverImage =
        patch.coverImage && patch.coverImage.startsWith("data:")
          ? await resolveUploadedImage("folder", id, patch.coverImage)
          : patch.coverImage;

      let replacedCoverUrl = "";
      const updated = await updateCmsDataAsync((current) => {
        const existingFolders = current.galleryFolders ?? [];
        const existing = existingFolders.find((f) => f.id === id);

        if (
          existing?.coverImage &&
          nextCoverImage !== undefined &&
          nextCoverImage !== existing.coverImage
        ) {
          replacedCoverUrl = existing.coverImage;
        }

        if (existing) {
          return {
            ...current,
            galleryFolders: existingFolders.map((folder) =>
              folder.id === id
                ? {
                    ...folder,
                    ...(patch.name !== undefined ? { name: sanitizePlainText(patch.name) } : {}),
                    ...(patch.description !== undefined
                      ? { description: sanitizePlainText(patch.description) || undefined }
                      : {}),
                    ...(nextCoverImage !== undefined
                      ? { coverImage: nextCoverImage || undefined }
                      : {}),
                    ...(patch.order !== undefined ? { order: Number(patch.order) } : {}),
                  }
                : folder
            ),
          };
        }

        // Override entry for a default folder
        const defaultDef = DEFAULT_FOLDERS.find((f) => f.id === id);
        if (!defaultDef) {
          return current;
        }

        const overrideEntry: CmsGalleryFolder = {
          id: defaultDef.id,
          name: patch.name !== undefined ? sanitizePlainText(patch.name) || defaultDef.name : defaultDef.name,
          description:
            patch.description !== undefined
              ? sanitizePlainText(patch.description) || undefined
              : defaultDef.description,
          coverImage:
            nextCoverImage !== undefined ? nextCoverImage || undefined : defaultDef.coverImage,
          order: patch.order !== undefined ? Number(patch.order) : defaultDef.order,
          isDefault: true,
        };

        return {
          ...current,
          galleryFolders: [...existingFolders, overrideEntry],
        };
      });

      if (replacedCoverUrl) {
        await deleteUploadedImageAsync(replacedCoverUrl);
      }

      revalidateSite(["/gallery", "/success-stories"]);
      return responsePayload(updated);
    }

    // Update a story / gallery image
    const nextImageSrc =
      patch.imageSrc && patch.imageSrc.startsWith("data:")
        ? await resolveUploadedImage("gallery", id, patch.imageSrc)
        : patch.imageSrc;

    let replacedImageUrl = "";
    const updated = await updateCmsDataAsync((current) => ({
      ...current,
      customStories: (current.customStories ?? []).map((item) => {
        if (item.id !== id) return item;
        if (item.imageSrc && nextImageSrc && nextImageSrc !== item.imageSrc) {
          replacedImageUrl = item.imageSrc;
        }
        return {
          ...item,
          ...(patch.folderId !== undefined
            ? { folderId: sanitizePlainText(patch.folderId) || DEFAULT_FOLDER_VISA_ID }
            : {}),
          ...(patch.name !== undefined ? { name: sanitizePlainText(patch.name) } : {}),
          ...(patch.from !== undefined ? { from: sanitizePlainText(patch.from) } : {}),
          ...(patch.visa !== undefined ? { visa: sanitizePlainText(patch.visa) } : {}),
          ...(patch.description !== undefined
            ? { description: sanitizePlainText(patch.description) || undefined }
            : {}),
          ...(nextImageSrc !== undefined ? { imageSrc: nextImageSrc } : {}),
        };
      }),
    }));

    if (replacedImageUrl) {
      await deleteUploadedImageAsync(replacedImageUrl);
    }

    revalidateSite(["/gallery", "/success-stories"]);
    return responsePayload(updated);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update gallery item." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await requireAdmin(request))) {
    return unauthorizedResponse();
  }

  try {
    const body = (await request.json()) as { target?: "folder" | "story"; id?: string };
    const { id } = body;
    if (!id) {
      return NextResponse.json({ error: "Missing ID." }, { status: 400 });
    }

    // Delete a custom folder (safely reassign its items to Visa Success Stories)
    if (body.target === "folder") {
      if (DEFAULT_FOLDER_ID_SET.has(id)) {
        return NextResponse.json(
          { error: "Built-in folders cannot be deleted. You can hide or rename them instead." },
          { status: 400 }
        );
      }

      let removedCover = "";
      const updated = await updateCmsDataAsync((current) => {
        const targetFolder = (current.galleryFolders ?? []).find((f) => f.id === id);
        if (targetFolder?.coverImage) removedCover = targetFolder.coverImage;
        return {
          ...current,
          galleryFolders: (current.galleryFolders ?? []).filter((f) => f.id !== id),
          customStories: (current.customStories ?? []).map((item) =>
            item.folderId === id ? { ...item, folderId: DEFAULT_FOLDER_VISA_ID } : item
          ),
        };
      });

      if (removedCover) {
        await deleteUploadedImageAsync(removedCover);
      }

      revalidateSite(["/gallery", "/success-stories"]);
      return responsePayload(updated);
    }

    // Delete a custom image / story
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
    return responsePayload(updated);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete gallery item." },
      { status: 500 }
    );
  }
}
