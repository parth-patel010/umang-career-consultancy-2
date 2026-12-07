"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  DEFAULT_STORIES,
  addGalleryStory,
  compressGalleryImage,
  deleteGalleryStory,
  getInitialGalleryState,
  loadGalleryState,
  toggleDefaultStoryVisibility,
  updateGalleryStory,
  type GalleryState,
  type SuccessStoryItem,
} from "@/lib/gallery/storiesStore";
import {
  getManualReviewCountOverride,
  getSavedGooglePlacesKey,
  PLACE_ID,
  saveGoogleReviewsSettings,
  useGoogleReviews,
} from "@/lib/reviews/googleReviews";

export default function AdminGalleryAndReviewsPage() {
  const [galleryState, setGalleryState] = useState<GalleryState>(() => getInitialGalleryState());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Add / Edit Story Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [visa, setVisa] = useState("Student Visa");
  const [description, setDescription] = useState("");
  const [imageSrc, setImageSrc] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Google Reviews Settings
  const {
    averageRating,
    totalReviewCount,
    reviews: activeReviews,
    source: reviewsSource,
    loading: reviewsLoading,
    refresh: refreshReviews,
  } = useGoogleReviews();
  const [googleKey, setGoogleKey] = useState(() => getSavedGooglePlacesKey());
  const [manualCountInput, setManualCountInput] = useState(() => {
    const override = getManualReviewCountOverride();
    return override ? String(override) : "";
  });
  const [reviewsSavedMsg, setReviewsSavedMsg] = useState("");

  useEffect(() => {
    loadGalleryState()
      .then((state) => setGalleryState(state))
      .finally(() => setLoading(false));
  }, []);

  async function handleImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressGalleryImage(file);
      setImageSrc(compressed);
      setStatusMsg(null);
    } catch {
      setStatusMsg({ type: "err", text: "Could not process selected image file." });
    }
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setFrom("");
    setVisa("Student Visa");
    setDescription("");
    setImageSrc("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function startEdit(story: SuccessStoryItem) {
    setEditingId(story.id);
    setName(story.name);
    setFrom(story.from);
    setVisa(story.visa);
    setDescription(story.description || "");
    setImageSrc(story.imageSrc);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setStatusMsg({ type: "err", text: "Please enter the student / client name." });
      return;
    }
    if (!imageSrc) {
      setStatusMsg({ type: "err", text: "Please upload a success story image or poster." });
      return;
    }

    setSaving(true);
    setStatusMsg(null);

    try {
      if (editingId) {
        const nextState = await updateGalleryStory(editingId, {
          name: name.trim(),
          from: from.trim(),
          visa: visa.trim() || "Visa",
          description: description.trim() || undefined,
          imageSrc,
        });
        setGalleryState(nextState);
        setStatusMsg({ type: "ok", text: "Success story updated!" });
      } else {
        const { state, persistedToServer } = await addGalleryStory({
          name: name.trim(),
          from: from.trim() || "Vadodara, Gujarat",
          visa: visa.trim() || "Visa",
          description: description.trim() || undefined,
          imageSrc,
        });
        setGalleryState(state);
        setStatusMsg({
          type: "ok",
          text: persistedToServer
            ? "Success story saved globally and published to the Gallery!"
            : "Success story added to Gallery! Note: configure Cloudflare KV (UMANG_KV) or run on Node server for cross-device sync.",
        });
      }
      resetForm();
    } catch {
      setStatusMsg({ type: "err", text: "Failed to save success story." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this success story from the gallery?")) return;
    const nextState = await deleteGalleryStory(id);
    setGalleryState(nextState);
    if (editingId === id) resetForm();
    setStatusMsg({ type: "ok", text: "Success story removed from gallery." });
  }

  async function handleToggleDefault(defaultId: string) {
    const nextState = await toggleDefaultStoryVisibility(defaultId);
    setGalleryState(nextState);
  }

  async function handleSaveReviewSettings(e: React.FormEvent) {
    e.preventDefault();
    const parsedOverride = manualCountInput.trim() ? Number(manualCountInput.trim()) : null;
    await saveGoogleReviewsSettings({
      apiKey: googleKey,
      manualReviewCount: parsedOverride && Number.isFinite(parsedOverride) ? parsedOverride : null,
    });
    await refreshReviews(true);
    setReviewsSavedMsg("Google Review settings saved globally & refreshed!");
    setTimeout(() => setReviewsSavedMsg(""), 3500);
  }

  return (
    <AdminShell title="Success Stories (Gallery) & Reviews">
      <div className="space-y-8">
        {/* Top Bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Manage Gallery Success Stories
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Upload new student/client visa posters or photos along with their name, location/university, visa badge, and story text.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin/poster-generator"
              className="text-xs font-semibold px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
            >
              AI Poster Generator →
            </Link>
            <Link
              href="/gallery"
              target="_blank"
              className="text-xs font-semibold px-3 py-2 rounded-lg bg-[#e52928] text-white hover:bg-[#c91e1d]"
            >
              View Public Gallery →
            </Link>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`rounded-xl border p-4 text-sm font-medium ${
              statusMsg.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Add / Edit Form + Live Card Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? "Edit Success Story" : "Add New Success Story to Gallery"}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-500 hover:text-slate-800 underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {/* Image Upload */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Poster / Photo Image *
              </label>
              <div
                onClick={() => fileRef.current?.click()}
                className="cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-[#e52928] transition-colors"
              >
                {imageSrc ? (
                  <div className="flex items-center gap-4 text-left">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageSrc}
                      alt="Preview"
                      className="h-24 w-20 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Image ready</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Click here to choose a different image
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="py-4">
                    <p className="text-sm font-semibold text-slate-700">
                      Click to upload Success Story Image / Poster
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      JPG, PNG, or WEBP (auto-optimized for fast loading)
                    </p>
                  </div>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImagePick}
                  className="hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Student / Client Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Mrunal Patel"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#e52928]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Visa / Achievement Badge *
                </label>
                <input
                  type="text"
                  required
                  value={visa}
                  onChange={(e) => setVisa(e.target.value)}
                  placeholder="e.g. UK Student Visa"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#e52928]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Location / University / Subtitle Text
              </label>
              <input
                type="text"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                placeholder="e.g. Vadodara, Gujarat or Bangor University, UK"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#e52928]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Success Story Caption / Text (Optional)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write a short congratulatory note, study details, or client highlight..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#e52928]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-[#e52928] hover:bg-[#c91e1d] text-white font-bold py-3 px-4 text-sm shadow-sm transition-colors disabled:opacity-60"
            >
              {saving
                ? "Saving Story..."
                : editingId
                  ? "Update Success Story"
                  : "Add to Gallery"}
            </button>
          </form>

          {/* Live Gallery Card Preview */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
                Live Gallery Card Preview
              </h3>
              <div className="max-w-[280px] mx-auto bg-white rounded-2xl border border-gray-200 shadow-md overflow-hidden flex flex-col">
                <div className="relative aspect-[4/5] w-full bg-slate-50 flex items-center justify-center overflow-hidden">
                  {imageSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageSrc}
                      alt="Story preview"
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <span className="text-xs text-slate-400 px-4 text-center">
                      Upload an image to preview how this card appears in the Gallery
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h4 className="text-base font-bold text-[#0a1e38]">
                    {name || "Student / Client Name"}
                  </h4>
                  <p className="mt-1 text-xs text-gray-500">
                    {from || "Vadodara, Gujarat"}
                  </p>
                  {description && (
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                      {description}
                    </p>
                  )}
                  <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-semibold">
                    ✓ {(visa || "Student Visa").toLowerCase().includes("approved") ? visa : `${visa || "Student Visa"} Approved`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Custom Added Stories */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Custom Added Success Stories ({galleryState.customStories.length})
            </h3>
            <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
              Storage: {galleryState.storageMode === "server" ? "Cloud / Server Synced" : "Browser Storage"}
            </span>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading stories...</p>
          ) : galleryState.customStories.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No custom success stories added yet. Use the form above to add one!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {galleryState.customStories.map((story) => (
                <div
                  key={story.id}
                  className="rounded-xl border border-slate-200 p-4 flex gap-3 items-start bg-slate-50/50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={story.imageSrc}
                    alt={story.name}
                    className="w-20 h-24 object-cover rounded-lg border border-slate-200 bg-white shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm text-slate-900 truncate">{story.name}</h4>
                    <p className="text-xs text-slate-500 truncate">{story.from}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 rounded-full">
                      {story.visa}
                    </span>
                    {story.description && (
                      <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">{story.description}</p>
                    )}
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(story)}
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(story.id)}
                        className="text-xs font-semibold text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Built-In Stories Visibility */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">
            Built-In Gallery Posters ({DEFAULT_STORIES.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DEFAULT_STORIES.map((story) => {
              const isHidden = galleryState.hiddenDefaultIds.includes(story.id);
              return (
                <div
                  key={story.id}
                  className={`rounded-xl border p-3 flex items-center gap-3 ${
                    isHidden ? "border-slate-200 bg-slate-100 opacity-60" : "border-slate-200 bg-white"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={story.imageSrc}
                    alt={story.name}
                    className="w-14 h-16 object-cover rounded-lg border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{story.name}</div>
                    <div className="text-xs text-slate-500 truncate">{story.visa}</div>
                    <button
                      type="button"
                      onClick={() => handleToggleDefault(story.id)}
                      className="mt-1 text-xs font-semibold text-[#e52928] hover:underline"
                    >
                      {isHidden ? "Restore to Gallery" : "Hide from Gallery"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Google Reviews & Footer Count Sync Settings */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Google Reviews Live Sync (4★ &amp; 5★ Only) &amp; Footer Count
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Place ID: <code className="bg-slate-100 px-1.5 py-0.5 rounded">{PLACE_ID}</code> • Currently displaying{" "}
                <strong>{averageRating.toFixed(1)}/5</strong> ({totalReviewCount} Reviews, {activeReviews.length} 4★–5★ cards loaded via{" "}
                {reviewsSource === "google_api" ? "Live Google API" : "Verified Cache"})
              </p>
            </div>
            <button
              type="button"
              onClick={() => refreshReviews(true)}
              disabled={reviewsLoading}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
            >
              {reviewsLoading ? "Syncing..." : "↻ Refresh Live Reviews"}
            </button>
          </div>

          <form onSubmit={handleSaveReviewSettings} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Google Places API Key (for live fetching 4★ &amp; 5★ reviews + live total count)
              </label>
              <input
                type="password"
                value={googleKey}
                onChange={(e) => setGoogleKey(e.target.value)}
                placeholder="AIza..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono outline-none focus:border-[#e52928]"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Or set <code>GOOGLE_PLACES_API_KEY</code> in Cloudflare Pages environment variables.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Footer Review Count Override (Optional fallback if no Google API Key)
              </label>
              <input
                type="number"
                min="1"
                value={manualCountInput}
                onChange={(e) => setManualCountInput(e.target.value)}
                placeholder="Auto from live Google / verified reviews"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#e52928]"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Leave empty to automatically match Google Places API or verified reviews count.
              </p>
            </div>

            <div className="md:col-span-2 flex items-center gap-3">
              <button
                type="submit"
                className="rounded-lg bg-[#0a1e38] hover:bg-[#122d52] text-white font-semibold px-4 py-2 text-xs"
              >
                Save Review Settings &amp; Sync Now
              </button>
              {reviewsSavedMsg && (
                <span className="text-xs font-semibold text-emerald-700">{reviewsSavedMsg}</span>
              )}
            </div>
          </form>
        </div>
      </div>
    </AdminShell>
  );
}
