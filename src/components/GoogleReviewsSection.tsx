"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  useGoogleReviews,
  WRITE_REVIEW_URL,
  VIEW_REVIEWS_URL,
  type ReviewItem,
} from "@/lib/reviews/googleReviews";

// Google Official G Multi-Color SVG Icon
function GoogleGIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

// Rating Stars in Google Gold (supports 1..5, shows muted stars for remaining if < 5)
function StarRating({ count = 5 }: { count?: number }) {
  const filled = Math.min(5, Math.max(0, Math.round(count)));
  return (
    <div className="flex items-center gap-0.5 text-[#FBBC05]">
      {[...Array(5)].map((_, i) => (
        <svg
          key={i}
          className={`w-4 h-4 ${i < filled ? "fill-[#FBBC05]" : "fill-slate-200"}`}
          viewBox="0 0 20 20"
          aria-hidden="true"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

export default function GoogleReviewsSection() {
  const { reviews, averageRating, totalReviewCount } = useGoogleReviews();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Strictly display 4-star and 5-star reviews only
  const topRatedReviews = reviews.filter((r) => r.rating >= 4);

  // Distribute into the 3-column layout matching the Google Reviews design:
  // Col 1: Business Summary Card + [2] (3rd review) + [5, 8...]
  // Col 2: [0], [3] (1st & 4th reviews) + [6, 9...]
  // Col 3: [1], [4] (2nd & 5th reviews) + [7, 10...]
  const col1Reviews = topRatedReviews.filter((_, i) => i === 2 || (i >= 5 && (i - 5) % 3 === 0));
  const col2Reviews = topRatedReviews.filter((_, i) => i === 0 || i === 3 || (i >= 5 && (i - 5) % 3 === 1));
  const col3Reviews = topRatedReviews.filter((_, i) => i === 1 || i === 4 || (i >= 5 && (i - 5) % 3 === 2));

  const handleShare = async (authorName: string) => {
    const shareText = `Check out this Google review for Umang Career Consultancy by ${authorName}!`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "Umang Career Consultancy Google Review",
          text: shareText,
          url: VIEW_REVIEWS_URL,
        });
        return;
      } catch {
        /* fallback to clipboard */
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(VIEW_REVIEWS_URL);
      setToastMessage("Link to Google reviews copied!");
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  return (
    <section className="relative w-full py-16 sm:py-24 bg-[#f8fafc] text-slate-900 border-t border-slate-200/80">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-xl text-sm font-medium flex items-center gap-2 animate-fade-in">
          <GoogleGIcon className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-xs mb-3">
            <GoogleGIcon className="w-4 h-4" />
            <span className="text-xs font-semibold tracking-wider text-slate-700 uppercase">
              Google Verified Reviews • 4★ &amp; 5★ Only
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0a1e38] tracking-tight">
            Real Reviews From Real Students &amp; Families
          </h2>
          <p className="mt-3 text-slate-600 max-w-2xl mx-auto text-sm sm:text-base">
            Trusted by 5,000+ applicants for Student Visas, Visitor Visas, and Tour Logistics.
          </p>
        </div>

        {/* 3-Column Responsive Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
          {/* COLUMN 1: Business Overview Card + Reviews */}
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-6 sm:p-7 flex flex-col items-center text-center">
              <div className="flex items-center justify-center mb-3">
                <span className="text-2xl font-bold tracking-tight select-none">
                  <span className="text-[#4285F4]">G</span>
                  <span className="text-[#EA4335]">o</span>
                  <span className="text-[#FBBC05]">o</span>
                  <span className="text-[#4285F4]">g</span>
                  <span className="text-[#34A853]">l</span>
                  <span className="text-[#EA4335]">e</span>
                </span>
              </div>

              <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                Umang Career Consultancy
              </h3>

              {/* Dynamic Rating + Stars + Total Review Count */}
              <div className="flex items-center justify-center gap-2.5 mt-3 mb-1">
                <span className="text-2xl font-extrabold text-slate-900 leading-none">
                  {averageRating.toFixed(1)}
                </span>
                <StarRating count={Math.round(averageRating)} />
              </div>
              <p className="text-xs font-medium text-slate-500 mb-4">
                Based on {totalReviewCount} Google Review{totalReviewCount === 1 ? "" : "s"}
              </p>

              {/* Overlapping User Avatars Stack */}
              <div className="flex items-center justify-center -space-x-2.5 mb-6">
                <div className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-white shadow-xs bg-slate-900">
                  <Image
                    src="/reviews-dhera.png"
                    alt="Dhera arts"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-white shadow-xs bg-slate-100">
                  <Image
                    src="/reviews-devika.png"
                    alt="Devika Shah"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white bg-[#43a047] border-2 border-white shadow-xs">
                  R
                </div>
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white bg-[#0288d1] border-2 border-white shadow-xs">
                  j
                </div>
              </div>

              {/* "Write a review" Button */}
              <a
                href={WRITE_REVIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-[#111827] hover:bg-black text-white text-sm font-semibold py-3 px-5 rounded-lg transition-colors shadow-xs text-center block"
              >
                Write a review
              </a>
            </div>

            {col1Reviews.map((review) => (
              <ReviewCard key={review.id} review={review} onShare={handleShare} />
            ))}
          </div>

          {/* COLUMN 2 */}
          <div className="flex flex-col gap-6">
            {col2Reviews.map((review) => (
              <ReviewCard key={review.id} review={review} onShare={handleShare} />
            ))}
          </div>

          {/* COLUMN 3 */}
          <div className="flex flex-col gap-6">
            {col3Reviews.map((review) => (
              <ReviewCard key={review.id} review={review} onShare={handleShare} />
            ))}
          </div>
        </div>

        {/* Bottom CTA to View More Google Reviews */}
        <div className="mt-12 text-center">
          <a
            href={VIEW_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-white border border-slate-300 text-slate-800 text-sm font-semibold shadow-xs hover:bg-slate-50 hover:border-slate-400 transition-all"
          >
            <GoogleGIcon className="w-4 h-4" />
            <span>Read all {totalReviewCount} reviews on Google Maps</span>
            <svg
              className="w-4 h-4 text-slate-500"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}

function ReviewCard({
  review,
  onShare,
}: {
  review: ReviewItem;
  onShare: (name: string) => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-6 flex flex-col justify-between hover:shadow-[0_4px_16px_rgba(0,0,0,0.08)] transition-shadow duration-200">
      <div>
        <div className="flex items-center gap-3 mb-3">
          {review.avatarType === "image" && review.avatarSrc ? (
            <div className="relative w-10 h-10 rounded-full overflow-hidden shrink-0 border border-slate-200 bg-slate-50">
              <Image
                src={review.avatarSrc}
                alt={review.authorName}
                fill
                className="object-cover"
              />
            </div>
          ) : (
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold text-white shrink-0 ${
                review.avatarBg || "bg-[#4285F4]"
              }`}
            >
              {review.avatarLetter || review.authorName.charAt(0)}
            </div>
          )}

          <div className="min-w-0">
            <h4 className="text-sm font-bold text-slate-900 truncate">
              {review.authorName}
            </h4>
            <span className="text-xs text-slate-500 block">
              {review.relativeTime}
            </span>
          </div>
        </div>

        <div className="mb-3">
          <StarRating count={review.rating} />
        </div>

        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line font-normal">
          {review.text}
        </p>
      </div>

      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
        <a
          href={review.reviewUrl || VIEW_REVIEWS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#4285F4] transition-colors"
        >
          <GoogleGIcon className="w-3.5 h-3.5" />
          <span>View on Google</span>
        </a>

        <button
          type="button"
          onClick={() => onShare(review.authorName)}
          aria-label={`Share review by ${review.authorName}`}
          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
        >
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="18" cy="5" r="3"></circle>
            <circle cx="6" cy="12" r="3"></circle>
            <circle cx="18" cy="19" r="3"></circle>
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
          </svg>
        </button>
      </div>
    </div>
  );
}
