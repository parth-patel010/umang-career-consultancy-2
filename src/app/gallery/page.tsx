import React, { Suspense } from "react";
import type { Metadata } from "next";
import SuccessStoriesContent from "@/components/SuccessStoriesContent";
import { readCmsDataAsync } from "@/lib/cms/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gallery | Success Stories & Global Openings | Umang Career Consultancy Vadodara",
  description:
    "Browse our gallery folders including Visa Success Stories and New Openings throughout the world — real students, families, and global opportunities from Umang Career Consultancy.",
  keywords: [
    "visa success stories",
    "student visa approved",
    "Umang Career Consultancy gallery",
    "new openings abroad",
    "Croatia work permit",
    "France student visa success",
    "Australia visitor visa approved",
    "visa consultant Vadodara",
  ],
};

export default async function GalleryPage() {
  const cms = await readCmsDataAsync();
  const initialData = {
    folders: cms.galleryFolders ?? [],
    hiddenDefaultFolderIds: cms.hiddenDefaultFolderIds ?? [],
    customStories: cms.customStories ?? [],
    hiddenDefaultIds: cms.hiddenDefaultStoryIds ?? [],
  };

  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-white" />}>
      <SuccessStoriesContent initialData={initialData} />
    </Suspense>
  );
}
