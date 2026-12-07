"use client";

import { useEffect, useState, useCallback } from "react";

export interface ReviewItem {
  id: string;
  authorName: string;
  avatarType: "image" | "initial";
  avatarSrc?: string;
  avatarBg?: string;
  avatarLetter?: string;
  rating: number;
  relativeTime: string;
  timestampOffsetMs: number;
  text: string;
  reviewUrl?: string;
}

export interface GoogleReviewsSummary {
  reviews: ReviewItem[];
  averageRating: number;
  totalReviewCount: number;
  source: "google_api" | "verified_cache";
  lastFetchedAt: number;
  error?: string;
}

export const PLACE_ID = "ChIJUf91DcvPXzkRzVzQvOPpCDQ";

export const WRITE_REVIEW_URL =
  "https://www.google.com/search?hl=en-IN&gl=in&q=First+Floor+25,+Umang+Career+Consultancy,+Siddheshwar+plaza,+New+VIP+Rd,+beside+Super+Bakers,+near+sheshnarayan+complex,+Jay+Ambe+Nagar,+Kishanwadi,+Vadodara,+Gujarat+390025&ludocid=3749503854120557773&lsig=AB86z5XHVsASlpe79PyuahiKvqfV#lrd=0x395fcfcb0d75ff51:0x3408e9e3bcd05ccd,3";

export const VIEW_REVIEWS_URL =
  "https://www.google.com/search?hl=en-IN&gl=in&q=First+Floor+25,+Umang+Career+Consultancy,+Siddheshwar+plaza,+New+VIP+Rd,+beside+Super+Bakers,+near+sheshnarayan+complex,+Jay+Ambe+Nagar,+Kishanwadi,+Vadodara,+Gujarat+390025&ludocid=3749503854120557773&lsig=AB86z5XHVsASlpe79PyuahiKvqfV#lrd=0x395fcfcb0d75ff51:0x3408e9e3bcd05ccd,1";

const CACHE_KEY = "umang_google_reviews_cache_v1";
const KEY_STORAGE = "umang_google_places_api_key";
const OVERRIDE_COUNT_STORAGE = "umang_google_review_count_override";
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const REVIEWS_UPDATED_EVENT = "umang:reviews-updated";
const CLOUDFLARE_CMS_API =
  process.env.NEXT_PUBLIC_UMANG_CMS_API_URL?.trim() ||
  "https://umang-cms-api.inquiry-pmwebsolutions.workers.dev";

export const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: "review-dhera",
    authorName: "Dhera arts & Creativity",
    avatarType: "image",
    avatarSrc: "/reviews-dhera.png",
    rating: 5,
    relativeTime: "3 hours ago",
    timestampOffsetMs: 3 * 60 * 60 * 1000,
    text: "I booked Goa packag trip and i get best price and best tour\nThank you Umang career consultantancy",
  },
  {
    id: "review-devika",
    authorName: "Devika Shah",
    avatarType: "image",
    avatarSrc: "/reviews-devika.png",
    rating: 5,
    relativeTime: "1 day ago",
    timestampOffsetMs: 24 * 60 * 60 * 1000,
    text: '"Thank you to UMANG CAREER CONSULTANCY for helping me get my France 🇫🇷 visa approved on the very first attempt! The entire process was smooth, professional and I truly appreciate their work 👏😊 Highly recommended!" ✨👍',
  },
  {
    id: "review-rohit",
    authorName: "Rohitsinh Rajput",
    avatarType: "initial",
    avatarLetter: "R",
    avatarBg: "bg-[#43a047]",
    rating: 5,
    relativeTime: "2 days ago",
    timestampOffsetMs: 48 * 60 * 60 * 1000,
    text: "best consultancy firm... great service provider",
  },
  {
    id: "review-jeel",
    authorName: "jeel kansara",
    avatarType: "initial",
    avatarLetter: "j",
    avatarBg: "bg-[#0288d1]",
    rating: 5,
    relativeTime: "2 days ago",
    timestampOffsetMs: 50 * 60 * 60 * 1000,
    text: "Excellent service! With their guidance and support, my parents successfully got their Canadian visas. Very professional, helpful, and reliable consultancy. Highly recommended!",
  },
  {
    id: "review-kunal",
    authorName: "Kunal Tayade",
    avatarType: "initial",
    avatarLetter: "K",
    avatarBg: "bg-[#e65100]",
    rating: 5,
    relativeTime: "4 days ago",
    timestampOffsetMs: 96 * 60 * 60 * 1000,
    text: "Got my France student visa approved with incredible support from Sudip Sir and the entire team. Transparent guidance with no false promises. Truly grateful!",
  },
  {
    id: "review-mrunal",
    authorName: "Mrunal Patel",
    avatarType: "initial",
    avatarLetter: "M",
    avatarBg: "bg-[#7c3aed]",
    rating: 5,
    relativeTime: "5 days ago",
    timestampOffsetMs: 120 * 60 * 60 * 1000,
    text: "Smooth and hassle-free UK student visa process. They guided me through every single document required. 100% recommended for overseas education!",
  },
];

export function formatTimeAgo(offsetMs: number): string {
  const seconds = Math.max(60, Math.floor(offsetMs / 1000));
  if (seconds < 3600) {
    const mins = Math.max(1, Math.floor(seconds / 60));
    return `${mins} min${mins > 1 ? "s" : ""} ago`;
  }
  const hours = Math.floor(seconds / 3600);
  if (hours < 24) {
    return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  }
  const days = Math.floor(hours / 24);
  if (days < 30) {
    return `${days} day${days > 1 ? "s" : ""} ago`;
  }
  const months = Math.floor(days / 30);
  return `${months} month${months > 1 ? "s" : ""} ago`;
}

/**
 * Keeps only 4-star and 5-star reviews and deduplicates by author name.
 */
export function filterHighRatedReviews(items: ReviewItem[]): ReviewItem[] {
  const onlyFourAndFive = items.filter((r) => {
    const rounded = Math.round(Number(r.rating) || 0);
    return rounded === 4 || rounded === 5;
  });

  const deduped = Array.from(
    new Map(
      onlyFourAndFive.map((item) => [item.authorName.trim().toLowerCase(), item])
    ).values()
  );

  return deduped
    .sort((a, b) => a.timestampOffsetMs - b.timestampOffsetMs)
    .map((r) => ({
      ...r,
      relativeTime: formatTimeAgo(r.timestampOffsetMs),
    }));
}

function getDefaultSummary(): GoogleReviewsSummary {
  const filtered = filterHighRatedReviews(INITIAL_REVIEWS);
  let overrideCount: number | null = null;
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(OVERRIDE_COUNT_STORAGE);
    const parsed = raw ? Number(raw) : NaN;
    if (Number.isFinite(parsed) && parsed > 0) overrideCount = Math.floor(parsed);
  }
  return {
    reviews: filtered,
    averageRating: 5.0,
    totalReviewCount: overrideCount ?? filtered.length,
    source: "verified_cache",
    lastFetchedAt: 0,
  };
}

interface RawPlacesV1Review {
  rating?: number;
  publishTime?: string;
  authorAttribution?: {
    displayName?: string;
    photoUri?: string;
    uri?: string;
  };
  text?: { text?: string };
  originalText?: { text?: string };
}

function mapPlacesV1Reviews(rawReviews: RawPlacesV1Review[]): ReviewItem[] {
  return rawReviews
    .filter((gr) => {
      const rating = Math.round(Number(gr?.rating) || 0);
      return rating === 4 || rating === 5;
    })
    .map((gr, idx) => {
      const publishTime = gr.publishTime ? new Date(gr.publishTime).getTime() : Date.now();
      const offset = Math.max(60_000, Date.now() - publishTime);
      const author = gr.authorAttribution?.displayName || "Google Reviewer";
      return {
        id: `api-review-${idx}-${author.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
        authorName: author,
        avatarType: gr.authorAttribution?.photoUri ? "image" : "initial",
        avatarSrc: gr.authorAttribution?.photoUri,
        avatarLetter: author.charAt(0).toUpperCase(),
        avatarBg: idx % 2 === 0 ? "bg-[#43a047]" : "bg-[#0288d1]",
        rating: Math.round(Number(gr.rating) || 5),
        relativeTime: formatTimeAgo(offset),
        timestampOffsetMs: offset,
        text: gr.text?.text || gr.originalText?.text || "",
        reviewUrl: gr.authorAttribution?.uri || VIEW_REVIEWS_URL,
      };
    });
}

let inflightFetch: Promise<GoogleReviewsSummary> | null = null;

export function getSavedGooglePlacesKey(): string {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem(KEY_STORAGE);
    if (stored?.trim()) return stored.trim();
  }
  return (
    process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
    ""
  );
}

export async function saveGoogleReviewsSettings({
  apiKey,
  manualReviewCount,
}: {
  apiKey?: string;
  manualReviewCount?: number | null;
}) {
  if (typeof window === "undefined") return;
  if (apiKey !== undefined) {
    if (apiKey.trim()) {
      localStorage.setItem(KEY_STORAGE, apiKey.trim());
    } else {
      localStorage.removeItem(KEY_STORAGE);
    }
  }
  if (manualReviewCount !== undefined) {
    if (manualReviewCount && manualReviewCount > 0) {
      localStorage.setItem(OVERRIDE_COUNT_STORAGE, String(Math.floor(manualReviewCount)));
    } else {
      localStorage.removeItem(OVERRIDE_COUNT_STORAGE);
    }
  }

  try {
    await fetch(`${CLOUDFLARE_CMS_API}/google-reviews-config`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(apiKey !== undefined ? { apiKey: apiKey.trim() } : {}),
        ...(manualReviewCount !== undefined ? { manualReviewCount } : {}),
      }),
    });
  } catch {
    // non-fatal fallback
  }

  localStorage.removeItem(CACHE_KEY);
  window.dispatchEvent(new CustomEvent(REVIEWS_UPDATED_EVENT));
}

export function getManualReviewCountOverride(): number | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(OVERRIDE_COUNT_STORAGE);
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
}

export async function fetchGoogleReviewsSummary(forceRefresh = false): Promise<GoogleReviewsSummary> {
  if (typeof window === "undefined") {
    return getDefaultSummary();
  }

  if (!forceRefresh) {
    try {
      const cachedRaw = localStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as GoogleReviewsSummary;
        if (
          cached &&
          Array.isArray(cached.reviews) &&
          Date.now() - (cached.lastFetchedAt || 0) < CACHE_TTL_MS
        ) {
          return {
            ...cached,
            reviews: filterHighRatedReviews(cached.reviews),
          };
        }
      }
    } catch {
      // ignore corrupted cache
    }
  }

  if (inflightFetch && !forceRefresh) {
    return inflightFetch;
  }

  inflightFetch = (async (): Promise<GoogleReviewsSummary> => {
    const base = getDefaultSummary();
    const clientApiKey = getSavedGooglePlacesKey();

    // 1. Try Cloudflare KV edge Worker & server endpoint first
    const serverEndpoints = [
      clientApiKey
        ? `${CLOUDFLARE_CMS_API}/google-reviews?key=${encodeURIComponent(clientApiKey)}${forceRefresh ? "&force=1" : ""}`
        : `${CLOUDFLARE_CMS_API}/google-reviews${forceRefresh ? "?force=1" : ""}`,
      clientApiKey
        ? `/api/public/google-reviews?key=${encodeURIComponent(clientApiKey)}`
        : "/api/public/google-reviews",
    ];
    for (const apiUrl of serverEndpoints) {
      try {
        const res = await fetch(apiUrl, { cache: "no-store" });
        const contentType = res.headers.get("content-type") || "";
        if (res.ok && contentType.includes("application/json")) {
          const data = await res.json();
          if (data && data.configured && !data.error) {
            const fetchedReviews = Array.isArray(data.reviews)
              ? filterHighRatedReviews(data.reviews)
              : [];
            const merged = filterHighRatedReviews([...fetchedReviews, ...INITIAL_REVIEWS]);
            const summary: GoogleReviewsSummary = {
              reviews: merged,
              averageRating: Number(data.rating) || 5.0,
              totalReviewCount: Number(data.userRatingCount) || base.totalReviewCount,
              source: "google_api",
              lastFetchedAt: Date.now(),
            };
            localStorage.setItem(CACHE_KEY, JSON.stringify(summary));
            window.dispatchEvent(new CustomEvent(REVIEWS_UPDATED_EVENT, { detail: summary }));
            return summary;
          }
          if (data && data.manualReviewCount && Number(data.manualReviewCount) > 0) {
            return {
              ...base,
              totalReviewCount: Number(data.manualReviewCount),
            };
          }
        }
      } catch {
        // try next endpoint
      }
    }

    // 2. Direct client-side Google Places API v1 fallback (supports CORS natively)
    if (clientApiKey) {
      try {
        const endpoint = `https://places.googleapis.com/v1/places/${PLACE_ID}?fields=reviews,rating,userRatingCount,displayName&key=${encodeURIComponent(clientApiKey)}`;
        const res = await fetch(endpoint, { cache: "no-store" });
        const contentType = res.headers.get("content-type") || "";
        if (res.ok && contentType.includes("application/json")) {
          const data = await res.json();
          const mapped = Array.isArray(data.reviews) ? mapPlacesV1Reviews(data.reviews) : [];
          const merged = filterHighRatedReviews([...mapped, ...INITIAL_REVIEWS]);
          const summary: GoogleReviewsSummary = {
            reviews: merged,
            averageRating: Number(data.rating) || 5.0,
            totalReviewCount: Number(data.userRatingCount) || merged.length,
            source: "google_api",
            lastFetchedAt: Date.now(),
          };
          localStorage.setItem(CACHE_KEY, JSON.stringify(summary));
          window.dispatchEvent(new CustomEvent(REVIEWS_UPDATED_EVENT, { detail: summary }));
          return summary;
        }
      } catch {
        // graceful fallback
      }
    }

    return base;
  })().finally(() => {
    inflightFetch = null;
  });

  return inflightFetch;
}

export function useGoogleReviews() {
  const [summary, setSummary] = useState<GoogleReviewsSummary>(() => getDefaultSummary());
  const [loading, setLoading] = useState<boolean>(false);

  const refresh = useCallback(async (force = false) => {
    setLoading(true);
    try {
      const next = await fetchGoogleReviewsSummary(force);
      setSummary(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchGoogleReviewsSummary(false).then((next) => {
      if (active) setSummary(next);
    });

    const onUpdate = (event: Event) => {
      const custom = event as CustomEvent<GoogleReviewsSummary | undefined>;
      if (custom.detail) {
        setSummary(custom.detail);
      } else {
        refresh(true);
      }
    };

    window.addEventListener(REVIEWS_UPDATED_EVENT, onUpdate);
    return () => {
      active = false;
      window.removeEventListener(REVIEWS_UPDATED_EVENT, onUpdate);
    };
  }, [refresh]);

  return { ...summary, loading, refresh };
}
