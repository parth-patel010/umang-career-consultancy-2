import { NextResponse } from "next/server";
import { readCmsDataAsync } from "@/lib/cms/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const cms = await readCmsDataAsync();
  return NextResponse.json(
    {
      persisted: true,
      folders: cms.galleryFolders ?? [],
      hiddenDefaultFolderIds: cms.hiddenDefaultFolderIds ?? [],
      customStories: cms.customStories ?? [],
      hiddenDefaultIds: cms.hiddenDefaultStoryIds ?? [],
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
