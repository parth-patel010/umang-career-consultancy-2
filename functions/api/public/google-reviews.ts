interface CfPagesContext {
  request: Request;
  env: {
    GOOGLE_PLACES_API_KEY?: string;
    NEXT_PUBLIC_GOOGLE_PLACES_API_KEY?: string;
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?: string;
    UMANG_KV?: {
      get: (key: string) => Promise<string | null>;
    };
  };
}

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
    id: `api-review-${idx}-${String(author).toLowerCase().replace(/[^a-z0-9]/g, "")}`,
    authorName: author,
    avatarType: photo ? "image" : "initial",
    avatarSrc: photo,
    avatarLetter: String(author).charAt(0).toUpperCase(),
    avatarBg: idx % 2 === 0 ? "bg-[#43a047]" : "bg-[#0288d1]",
    rating,
    relativeTime: gr.relative_time_description || gr.relativePublishTimeDescription || "Recently",
    timestampOffsetMs: offset,
    text,
    reviewUrl: uri,
  };
}

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=300",
    },
  });
}

export async function onRequestGet(context: CfPagesContext) {
  const url = new URL(context.request.url);
  const keyFromQuery = url.searchParams.get("key")?.trim();
  const kvKey = context.env.UMANG_KV
    ? await context.env.UMANG_KV.get("google_places_api_key").catch(() => null)
    : null;

  const apiKey =
    keyFromQuery ||
    context.env.GOOGLE_PLACES_API_KEY?.trim() ||
    context.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY?.trim() ||
    context.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
    kvKey?.trim() ||
    "";

  if (!apiKey) {
    return json({ configured: false, reviews: [], rating: null, userRatingCount: null });
  }

  try {
    const v1Res = await fetch(
      `https://places.googleapis.com/v1/places/${PLACE_ID}?fields=reviews,rating,userRatingCount,displayName&key=${encodeURIComponent(apiKey)}`
    );
    if (v1Res.ok) {
      const v1 = (await v1Res.json()) as {
        reviews?: RawGoogleReview[];
        rating?: number;
        userRatingCount?: number;
      };
      const reviews = Array.isArray(v1.reviews)
        ? v1.reviews.map((gr, idx) => mapReview(gr, idx, false)).filter(Boolean)
        : [];
      return json({
        configured: true,
        rating: v1.rating ?? 5.0,
        userRatingCount: v1.userRatingCount ?? reviews.length,
        reviews,
      });
    }
  } catch {
    // Fallback to Legacy API
  }

  try {
    const legacyRes = await fetch(
      `https://maps.googleapis.com/maps/api/place/details/json?place_id=${PLACE_ID}&fields=reviews,rating,user_ratings_total,name&reviews_sort=newest&key=${encodeURIComponent(apiKey)}`
    );
    if (legacyRes.ok) {
      const legacy = (await legacyRes.json()) as {
        status?: string;
        result?: {
          reviews?: RawGoogleReview[];
          rating?: number;
          user_ratings_total?: number;
        };
      };
      if (legacy.status === "OK" && legacy.result) {
        const reviews = Array.isArray(legacy.result.reviews)
          ? legacy.result.reviews
              .map((gr, idx) => mapReview(gr, idx, true))
              .filter(Boolean)
          : [];
        return json({
          configured: true,
          rating: legacy.result.rating ?? 5.0,
          userRatingCount: legacy.result.user_ratings_total ?? reviews.length,
          reviews,
        });
      }
    }
  } catch {
    // Fall through
  }

  return json({ configured: true, error: "Could not fetch from Google Places API", reviews: [] }, 502);
}
