"use client";

import React from "react";

interface InstagramReelCardProps {
  reelId: string;
  title: string;
  permalink?: string;
  buttonLabel: string;
  caption?: string;
  variant?: "light" | "dark";
}

/**
 * Reusable responsive Instagram Reel embed card matching the site's visual styling.
 */
export default function InstagramReelCard({
  reelId,
  title,
  permalink,
  buttonLabel,
  caption,
  variant = "light",
}: InstagramReelCardProps) {
  const embedSrc = `https://www.instagram.com/reel/${reelId}/embed/`;
  const href = permalink || `https://www.instagram.com/reel/${reelId}/`;

  return (
    <div className="flex flex-col items-center w-full">
      <div className="relative w-full max-w-[380px] h-[520px] sm:h-[580px] rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-slate-900">
        <iframe
          src={embedSrc}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          scrolling="no"
          loading="lazy"
          className="w-full h-full border-0"
        />
      </div>

      <div className="mt-3.5 flex flex-col items-center gap-2 text-center max-w-sm">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#833ab4] via-[#fd1d1d] to-[#fcb045] hover:opacity-95 text-white font-bold text-xs shadow-md transition-transform hover:scale-105 active:scale-95"
        >
          <svg className="w-4 h-4 fill-white shrink-0" viewBox="0 0 24 24">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
          </svg>
          <span>{buttonLabel}</span>
        </a>
        {caption && (
          <span
            className={`text-xs font-medium ${
              variant === "dark" ? "text-slate-300" : "text-slate-500"
            }`}
          >
            {caption}
          </span>
        )}
      </div>
    </div>
  );
}
