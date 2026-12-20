"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  buildInitialGalleryFromPayload,
  DEFAULT_FOLDER_VISA_ID,
  loadGalleryState,
  resolveFolderCover,
  STORIES_UPDATED_EVENT,
  type GalleryFolderItem,
  type GalleryState,
  type SuccessStoryItem,
} from "@/lib/gallery/storiesStore";

interface InitialGalleryPayload {
  folders?: GalleryFolderItem[];
  hiddenDefaultFolderIds?: string[];
  customStories?: SuccessStoryItem[];
  hiddenDefaultIds?: string[];
}

function ImageIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </svg>
  );
}

function FolderEmptyPlaceholder({ name }: { name: string }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 text-slate-400 p-6 text-center">
      <svg
        className="w-12 h-12 mb-2 stroke-slate-300"
        viewBox="0 0 24 24"
        fill="none"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
      <span className="text-xs font-medium text-slate-400 line-clamp-2">{name}</span>
    </div>
  );
}

function SmartImage({
  src,
  alt,
  className,
  sizes,
}: {
  src: string;
  alt: string;
  className: string;
  sizes?: string;
}) {
  const isRaw =
    src.startsWith("data:") || src.startsWith("http") || src.startsWith("/api/public/image");
  if (isRaw) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={className} />;
  }
  return <Image src={src} alt={alt} fill className={className} sizes={sizes} />;
}

export default function SuccessStoriesContent({
  initialData,
}: {
  initialData?: InitialGalleryPayload;
}) {
  const searchParams = useSearchParams();
  const activeFolderId = searchParams.get("folder");

  const [galleryState, setGalleryState] = useState<GalleryState>(() =>
    buildInitialGalleryFromPayload(initialData)
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      const next = await loadGalleryState();
      if (active) {
        setGalleryState(next);
      }
    };

    refresh();
    window.addEventListener(STORIES_UPDATED_EVENT, refresh);
    return () => {
      active = false;
      window.removeEventListener(STORIES_UPDATED_EVENT, refresh);
    };
  }, []);

  const folders = galleryState.visibleFolders;
  const activeFolder = useMemo(
    () => (activeFolderId ? folders.find((f) => f.id === activeFolderId) || null : null),
    [activeFolderId, folders]
  );

  const folderItems = useMemo(() => {
    if (!activeFolder) return [];
    return galleryState.allStories.filter((s) => s.folderId === activeFolder.id);
  }, [activeFolder, galleryState.allStories]);

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  const showPrev = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null || folderItems.length === 0
        ? null
        : (prev - 1 + folderItems.length) % folderItems.length
    );
  }, [folderItems.length]);
  const showNext = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null || folderItems.length === 0 ? null : (prev + 1) % folderItems.length
    );
  }, [folderItems.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, closeLightbox, showPrev, showNext]);

  const activeLightboxItem =
    lightboxIndex !== null && folderItems[lightboxIndex] ? folderItems[lightboxIndex] : null;

  return (
    <main className="bg-white min-h-[70vh]">
      {/* ================= GALLERY HEADER (matches reference style) ================= */}
      <section className="pt-10 sm:pt-14 pb-16 sm:pb-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {!activeFolder ? (
            <>
              {/* Reference-style heading: red dash + "Gallery" */}
              <div className="flex items-center gap-4 mb-10 sm:mb-14">
                <span className="w-8 sm:w-10 h-[3px] bg-[#e52928] rounded-full shrink-0" />
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-none">
                  <span className="text-[#0a1e38]">Gal</span>
                  <span className="text-[#e52928]">lery</span>
                </h1>
              </div>

              {/* 3-Column Centered Folder Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 lg:gap-x-10 gap-y-12 lg:gap-y-14 justify-items-center">
                {folders.map((folder) => {
                  const itemsInFolder = galleryState.allStories.filter(
                    (s) => s.folderId === folder.id
                  );
                  const coverSrc = resolveFolderCover(folder, galleryState.allStories);

                  return (
                    <div
                      key={folder.id}
                      className="group w-full max-w-[380px] flex flex-col items-center text-center"
                    >
                      {/* Folder Title above the card */}
                      <h2 className="text-xl sm:text-[22px] font-extrabold text-[#0a1e38] leading-snug mb-4 min-h-[3.2rem] flex items-end justify-center px-2">
                        <Link
                          href={`/gallery?folder=${encodeURIComponent(folder.id)}`}
                          className="hover:text-[#e52928] transition-colors"
                        >
                          {folder.name}
                        </Link>
                      </h2>

                      {/* Rounded Folder Cover Card */}
                      <Link
                        href={`/gallery?folder=${encodeURIComponent(folder.id)}`}
                        aria-label={`Open ${folder.name} folder`}
                        className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-slate-50 border border-slate-200/80 shadow-[0_6px_24px_rgba(10,30,56,0.06)] group-hover:shadow-[0_14px_32px_rgba(10,30,56,0.12)] group-hover:border-slate-300 transition-all duration-300"
                      >
                        {coverSrc ? (
                          <SmartImage
                            src={coverSrc}
                            alt={folder.name}
                            className="w-full h-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03]"
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          />
                        ) : (
                          <FolderEmptyPlaceholder name={folder.name} />
                        )}

                        {itemsInFolder.length > 0 && (
                          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#0a1e38]/85 text-white text-[11px] font-semibold backdrop-blur-xs shadow-xs">
                            {itemsInFolder.length}{" "}
                            {itemsInFolder.length === 1 ? "Photo" : "Photos"}
                          </span>
                        )}
                      </Link>

                      {/* Dark Navy "See More" Button centered beneath */}
                      <Link
                        href={`/gallery?folder=${encodeURIComponent(folder.id)}`}
                        className="mt-5 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0f294a] hover:bg-[#e52928] text-white text-sm font-semibold shadow-sm hover:shadow-md transition-all duration-200 active:scale-95"
                      >
                        <ImageIcon className="w-4 h-4 shrink-0" />
                        <span>See More</span>
                      </Link>
                    </div>
                  );
                })}
              </div>

              {folders.length === 0 && (
                <div className="py-16 text-center text-slate-500">
                  No gallery folders are published yet.
                </div>
              )}
            </>
          ) : (
            /* ================= INSIDE SELECTED FOLDER VIEW ================= */
            <>
              <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <Link
                    href="/gallery"
                    onClick={() => setLightboxIndex(null)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#0a1e38] hover:text-[#e52928] transition-colors mb-4"
                  >
                    <svg
                      className="w-4 h-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                    <span>Back to All Folders</span>
                  </Link>

                  <div className="flex items-center gap-3.5">
                    <span className="w-7 sm:w-9 h-[3px] bg-[#e52928] rounded-full shrink-0" />
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0a1e38] tracking-tight">
                      {activeFolder.name}
                    </h1>
                  </div>

                  {activeFolder.description && (
                    <p className="mt-2.5 text-sm sm:text-base text-slate-600 max-w-2xl">
                      {activeFolder.description}
                    </p>
                  )}
                </div>

                <span className="px-3.5 py-1.5 rounded-full bg-slate-100 text-[#0a1e38] text-xs font-bold">
                  {folderItems.length} {folderItems.length === 1 ? "Item" : "Items"}
                </span>
              </div>

              {folderItems.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 py-20 px-6 text-center">
                  <ImageIcon className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                  <p className="text-base font-semibold text-slate-700">
                    No images in this folder yet
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    Add images to &ldquo;{activeFolder.name}&rdquo; from the Admin Panel.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-7">
                  {folderItems.map((story, idx) => {
                    const isVisaFolder = story.folderId === DEFAULT_FOLDER_VISA_ID;
                    const badgeText = story.visa
                      ? isVisaFolder && !story.visa.toLowerCase().includes("approved")
                        ? `${story.visa} Approved`
                        : story.visa
                      : "";

                    return (
                      <button
                        type="button"
                        key={story.id}
                        onClick={() => setLightboxIndex(idx)}
                        className="group text-left bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:border-slate-300 transition-all duration-300 overflow-hidden flex flex-col cursor-pointer"
                      >
                        <div className="relative aspect-[4/5] w-full overflow-hidden bg-slate-50">
                          <SmartImage
                            src={story.imageSrc}
                            alt={badgeText ? `${story.name} - ${badgeText}` : story.name}
                            className="w-full h-full object-contain p-1.5 group-hover:scale-[1.03] transition-transform duration-500"
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          />
                        </div>
                        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between w-full">
                          <div>
                            <h3 className="text-base font-bold text-[#0a1e38] group-hover:text-[#e52928] transition-colors">
                              {story.name}
                            </h3>
                            {story.from && (
                              <p className="mt-1 text-xs sm:text-sm text-slate-500">{story.from}</p>
                            )}
                            {story.description && (
                              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                                {story.description}
                              </p>
                            )}
                          </div>

                          {badgeText && (
                            <div
                              className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold self-start ${
                                isVisaFolder
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-[#0a1e38]/10 text-[#0a1e38]"
                              }`}
                            >
                              {isVisaFolder ? (
                                <svg
                                  width="13"
                                  height="13"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              ) : (
                                <svg
                                  width="13"
                                  height="13"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <circle cx="12" cy="12" r="10" />
                                  <line x1="2" y1="12" x2="22" y2="12" />
                                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                                </svg>
                              )}
                              <span>{badgeText}</span>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ================= LIGHTBOX MODAL ================= */}
      {activeLightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxItem.name}
          onClick={closeLightbox}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Close preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-xl font-bold cursor-pointer"
          >
            ×
          </button>

          {folderItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  showPrev();
                }}
                aria-label="Previous image"
                className="absolute left-3 sm:left-6 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-2xl font-bold cursor-pointer"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  showNext();
                }}
                aria-label="Next image"
                className="absolute right-3 sm:right-6 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-2xl font-bold cursor-pointer"
              >
                ›
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full flex flex-col items-center gap-4"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeLightboxItem.imageSrc}
              alt={activeLightboxItem.name}
              className="max-h-[75vh] w-auto max-w-full rounded-xl shadow-2xl object-contain bg-white"
            />
            <div className="text-center text-white px-4">
              <h3 className="text-lg font-bold">{activeLightboxItem.name}</h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                {[activeLightboxItem.from, activeLightboxItem.visa].filter(Boolean).join(" • ")}
              </p>
              {activeLightboxItem.description && (
                <p className="text-xs sm:text-sm text-slate-200 mt-1.5 max-w-xl mx-auto">
                  {activeLightboxItem.description}
                </p>
              )}
              {folderItems.length > 1 && lightboxIndex !== null && (
                <p className="text-[11px] text-slate-400 mt-2">
                  {lightboxIndex + 1} / {folderItems.length}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= CTA SECTION ================= */}
      <section className="bg-gradient-to-r from-[#0a1e38] to-[#14304d] py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white">
            Your Success Story Starts Here
          </h2>
          <p className="mt-4 text-gray-300 text-lg max-w-2xl mx-auto">
            Join hundreds of students and families who trusted Umang Career
            Consultancy to guide their journey abroad. Get expert visa
            consultation today.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/contact-us"
              className="inline-flex items-center justify-center px-8 py-3.5 bg-[#e52928] text-white font-semibold rounded-lg hover:bg-[#d12322] transition-colors"
            >
              Get Free Consultation
            </Link>
            <Link
              href="/about-us"
              className="inline-flex items-center justify-center px-8 py-3.5 bg-white/10 text-white font-semibold rounded-lg hover:bg-white/20 border border-white/20 transition-colors"
            >
              About Us
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
