import { NextResponse } from "next/server";
import { readCmsDataAsync } from "@/lib/cms/store";

export async function GET() {
  const cms = await readCmsDataAsync();
  return NextResponse.json({
    persisted: true,
    customStories: cms.customStories ?? [],
    hiddenDefaultIds: cms.hiddenDefaultStoryIds ?? [],
  });
}
