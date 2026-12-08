import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, unauthorizedResponse } from "@/lib/cms/auth";
import { readCmsDataAsync, updateCmsDataAsync } from "@/lib/cms/store";

export const dynamic = "force-dynamic";

const PLACE_ID = "ChIJUf91DcvPXzkRzVzQvOPpCDQ";
const VIEW_REVIEWS_URL =
  "https://www.google.com/search?hl=en-IN&gl=in&q=First+Floor+25,+Umang+Career+Consultancy,+Siddheshwar+plaza,+New+VIP+Rd,+beside+Super+Bakers,+near+sheshnarayan+complex,+Jay+Ambe+Nagar,+Kishanwadi,+Vadodara,+Gujarat+390025&ludocid=3749503854120557773&lsig=AB86z5XHVsASlpe79PyuahiKvqfV#lrd=0x395fcfcb0d75ff51:0x3408e9e3bcd05ccd,1";

interface RawGoogleReview {
  rating?: number;
  author_name?: string;
  authorAttribution?: { displayName?: string; photoUri?: string; uri?: string };
  time?: number;
  publishTime?: string;
  profile_photo_url?: string;
  text?: string | { text?: string };
  originalText?: { text?: string };
  author_url?: string;
  relative_time_description?: string;
  relativePublishTimeDescription?: string;
}

function mapReview(gr: RawGoogleReview, idx: number, isLegacy: boolean) {
  const rating = Math.round(Number(gr?.rating) || 0);
  if (rating !== 4 && rating !== 5) return null;

  const author = isLegacy
    ? gr.author_name || "Google Reviewer"
    : gr.authorAttribution?.displayName || "Google Reviewer";
  const publishMs = isLegacy
    ? Number(gr.time)
      ? Number(gr.time) * 1000
      : Date.now()
    : gr.publishTime
      ? new Date(gr.publishTime).getTime()
      : Date.now();
  const offset = Math.max(60_000, Date.now() - publishMs);
  const photo = isLegacy ? gr.profile_photo_url : gr.authorAttribution?.photoUri;
  const text = isLegacy
    ? typeof gr.text === "string"
      ? gr.text
      : ""
    : typeof gr.text === "object"
      ? gr.text?.text || gr.originalText?.text || ""
      : gr.originalText?.text || "";
  const uri = isLegacy
    ? gr.author_url || VIEW_REVIEWS_URL
    : gr.authorAttribution?.uri || VIEW_REVIEWS_URL;

  return {
    id: `api-review-${idx}-${author.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
    authorName: author,
    avatarType: photo ? "image" : "initial",
    avatarSrc: photo,
    avatarLetter: author.charAt(0).toUpperCase(),
    avatarBg: idx % 2 === 0 ? "bg-[#43a047]" : "bg-[#0288d1]",
    rating,
    relativeTime: gr.relative_time_description || gr.relativePublishTimeDescription || "Recently",
    timestampOffsetMs: offset,
    text,
    reviewUrl: uri,
  };
}

export async function GET(request: NextRequest) {
  const cms = await readCmsDataAsync();
  const keyFromQuery = request.nextUrl.searchParams.get("key")?.trim();
  const savedKey = (cms.contentOverrides?.["site.googlePlacesApiKey"] || "").trim();
  const manualRaw = cms.contentOverrides?.["site.manualReviewCount"];
  const manualReviewCount = manualRaw && Number(manualRaw) > 0 ? Number(manualRaw) : null;

  const apiKey =
    keyFromQuery ||
    process.env.GOOGLE_PLACES_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
    savedKey;

  if (!apiKey) {
    return NextResponse.json({
      configured: false,
      manualReviewCount,
      reviews: [],
      rating: null,
      userRatingCount: manualReviewCount,
    });
  }

  // Try Google Places API (New v1)
  try {
    const v1Res = await fetch(
      `https://places.googleapis.com/v1/places/${PLACE_ID}?fields=reviews,rating,userRatingCount,displayName&key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" }
    );
    if (v1Res.ok) {
      const v1 = await v1Res.json();
      const reviews = Array.isArray(v1.reviews)
        ? (v1.reviews as RawGoogleReview[]).map((gr, idx) => mapReview(gr, idx, false)).filter(Boolean)
        : [];
      return NextResponse.json({
        configured: true,
        rating: v1.rating ?? 5.0,
        userRatingCount: v1.userRatingCount ?? manualReviewCount ?? reviews.length,
        reviews,
      });
    }
  } catch {
    // Fall back to Legacy Places Details API
  }

  // Fallback to Legacy Google Places Details API (reviews_sort=newest)
  try {
    const legacyRes = await fetch(
      `https://maps.googleapis.com/maps/api/place/details/json?place_id=${PLACE_ID}&fields=reviews,rating,user_ratings_total,name&reviews_sort=newest&key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" }
    );
    if (legacyRes.ok) {
      const legacy = await legacyRes.json();
      if (legacy.status === "OK" && legacy.result) {
        const reviews = Array.isArray(legacy.result.reviews)
          ? (legacy.result.reviews as RawGoogleReview[])
              .map((gr, idx) => mapReview(gr, idx, true))
              .filter(Boolean)
          : [];
        return NextResponse.json({
          configured: true,
          rating: legacy.result.rating ?? 5.0,
          userRatingCount: legacy.result.user_ratings_total ?? manualReviewCount ?? reviews.length,
          reviews,
        });
      }
    }
  } catch {
    // Fall through
  }

  return NextResponse.json(
    { configured: true, error: "Could not fetch from Google Places API", manualReviewCount, reviews: [] },
    { status: 502 }
  );
}

export async function POST(request: NextRequest) {
  if (!(await requireAdmin(request))) {
    return unauthorizedResponse();
  }

  try {
    const body = (await request.json()) as {
      apiKey?: string;
      manualReviewCount?: number | null;
    };

    await updateCmsDataAsync((current) => {
      const nextOverrides = { ...(current.contentOverrides ?? {}) };

      if (body.apiKey !== undefined) {
        if (body.apiKey.trim()) {
          nextOverrides["site.googlePlacesApiKey"] = body.apiKey.trim();
        } else {
          delete nextOverrides["site.googlePlacesApiKey"];
        }
      }

      if (body.manualReviewCount !== undefined) {
        if (body.manualReviewCount && Number(body.manualReviewCount) > 0) {
          nextOverrides["site.manualReviewCount"] = String(Math.floor(Number(body.manualReviewCount)));
        } else {
          delete nextOverrides["site.manualReviewCount"];
        }
      }

      return {
        ...current,
        contentOverrides: nextOverrides,
      };
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save settings" },
      { status: 500 }
    );
  }
}
