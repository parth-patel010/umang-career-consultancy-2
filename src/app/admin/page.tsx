"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { getInitialGalleryState, loadGalleryState } from "@/lib/gallery/storiesStore";
import { useGoogleReviews } from "@/lib/reviews/googleReviews";

export default function AdminDashboardPage() {
  const [inquiryCount, setInquiryCount] = useState(0);
  const [unread, setUnread] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [storyCount, setStoryCount] = useState(() => getInitialGalleryState().allStories.length);
  const [folderCount, setFolderCount] = useState(() => getInitialGalleryState().visibleFolders.length);
  const { totalReviewCount, averageRating } = useGoogleReviews();

  useEffect(() => {
    fetch("/api/admin/submissions")
      .then(async (response) => {
        if (!response.ok || !(response.headers.get("content-type") || "").includes("application/json")) return null;
        return response.json();
      })
      .then((data) => {
        if (!data) return;
        const submissions = data.submissions ?? [];
        setInquiryCount(submissions.length);
        setUnread(submissions.filter((item: { read: boolean }) => !item.read).length);
      })
      .catch(() => {});

    fetch("/api/admin/content")
      .then(async (response) => {
        if (!response.ok || !(response.headers.get("content-type") || "").includes("application/json")) return null;
        return response.json();
      })
      .then((data) => {
        if (data) setPageCount((data.pages ?? []).length);
      })
      .catch(() => {});

    loadGalleryState().then((s) => {
      setStoryCount(s.allStories.length);
      setFolderCount(s.visibleFolders.length);
    });
  }, []);

  const cards = [
    {
      href: "/admin/gallery",
      title: "Gallery & Folders",
      detail: `${folderCount} folders • ${storyCount} photos • Google ${averageRating.toFixed(1)}★ (${totalReviewCount})`,
    },
    {
      href: "/admin/poster-generator",
      title: "AI Poster Generator",
      detail: "Generate visa achievement posters using AI",
    },
    {
      href: "/admin/content",
      title: "Page Content",
      detail: pageCount ? `${pageCount} editable areas` : "Edit website copy",
    },
    {
      href: "/admin/media",
      title: "Images",
      detail: "Replace photos and logos",
    },
    {
      href: "/admin/inquiries",
      title: "Inquiries",
      detail: `${unread} unread of ${inquiryCount}`,
    },
  ];

  return (
    <AdminShell title="Dashboard">
      <p className="mb-6 text-sm text-slate-600">
        Add success stories to the gallery, generate AI visa posters, and manage reviews &amp; site content.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-[#e52928] transition-colors"
          >
            <h2 className="text-lg font-semibold">{card.title}</h2>
            <p className="mt-2 text-sm text-slate-500">{card.detail}</p>
          </Link>
        ))}
      </div>
    </AdminShell>
  );
}
