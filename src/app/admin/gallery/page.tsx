"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  addGalleryStory,
  compressGalleryImage,
  createGalleryFolder,
  DEFAULT_FOLDER_VISA_ID,
  DEFAULT_STORIES,
  deleteGalleryFolder,
  deleteGalleryStory,
  getDefaultGalleryState,
  loadGalleryState,
  resolveFolderCover,
  toggleDefaultFolderVisibility,
  toggleDefaultStoryVisibility,
  updateGalleryFolder,
  updateGalleryStory,
  type GalleryFolderItem,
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
  const [galleryState, setGalleryState] = useState<GalleryState>(() => getDefaultGalleryState());
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Folder Create / Edit State
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [folderName, setFolderName] = useState("");
  const [folderDesc, setFolderDesc] = useState("");
  const [folderCover, setFolderCover] = useState("");
  const [folderCoverCleared, setFolderCoverCleared] = useState(false);
  const [savingFolder, setSavingFolder] = useState(false);
  const folderCoverRef = useRef<HTMLInputElement>(null);

  // Story / Image Add / Edit Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string>(DEFAULT_FOLDER_VISA_ID);
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [visa, setVisa] = useState("");
  const [description, setDescription] = useState("");
  const [imageSrc, setImageSrc] = useState<string>("");
  const [savingStory, setSavingStory] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Folder filter for listing items
  const [filterFolderId, setFilterFolderId] = useState<string>("all");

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

  const folderMap = useMemo(
    () => new Map(galleryState.allFolders.map((f) => [f.id, f])),
    [galleryState.allFolders]
  );

  const countByFolder = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of galleryState.allStories) {
      const fid = s.folderId || DEFAULT_FOLDER_VISA_ID;
      map.set(fid, (map.get(fid) || 0) + 1);
    }
    return map;
  }, [galleryState.allStories]);

  const filteredCustomStories = useMemo(() => {
    if (filterFolderId === "all") return galleryState.customStories;
    return galleryState.customStories.filter(
      (s) => (s.folderId || DEFAULT_FOLDER_VISA_ID) === filterFolderId
    );
  }, [filterFolderId, galleryState.customStories]);

  const showBuiltInVisaPosters =
    filterFolderId === "all" || filterFolderId === DEFAULT_FOLDER_VISA_ID;

  // -------- Folder Handlers --------
  async function handleFolderCoverPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressGalleryImage(file);
      setFolderCover(compressed);
      setFolderCoverCleared(false);
    } catch {
      setStatusMsg({ type: "err", text: "Could not process folder cover image." });
    }
  }

  function resetFolderForm() {
    setEditingFolderId(null);
    setFolderName("");
    setFolderDesc("");
    setFolderCover("");
    setFolderCoverCleared(false);
    if (folderCoverRef.current) folderCoverRef.current.value = "";
  }

  function startEditFolder(folder: GalleryFolderItem) {
    setEditingFolderId(folder.id);
    setFolderName(folder.name);
    setFolderDesc(folder.description || "");
    setFolderCover(folder.coverImage || "");
    setFolderCoverCleared(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleFolderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!folderName.trim()) {
      setStatusMsg({ type: "err", text: "Please enter a folder name." });
      return;
    }

    setSavingFolder(true);
    setStatusMsg(null);
    try {
      if (editingFolderId) {
        const nextState = await updateGalleryFolder(editingFolderId, {
          name: folderName.trim(),
          description: folderDesc.trim(),
          ...(folderCoverCleared
            ? { coverImage: "" }
            : folderCover
              ? { coverImage: folderCover }
              : {}),
        });
        setGalleryState(nextState);
        setStatusMsg({ type: "ok", text: `Folder "${folderName.trim()}" updated!` });
      } else {
        const nextState = await createGalleryFolder({
          name: folderName.trim(),
          description: folderDesc.trim() || undefined,
          coverImage: folderCover || undefined,
        });
        setGalleryState(nextState);
        const created = nextState.allFolders[nextState.allFolders.length - 1];
        if (created) {
          setSelectedFolderId(created.id);
          setFilterFolderId(created.id);
        }
        setStatusMsg({
          type: "ok",
          text: `Folder "${folderName.trim()}" created! You can now add images into it below.`,
        });
      }
      resetFolderForm();
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save folder.",
      });
    } finally {
      setSavingFolder(false);
    }
  }

  async function handleDeleteFolder(folder: GalleryFolderItem) {
    const itemCount = countByFolder.get(folder.id) || 0;
    const msg =
      itemCount > 0
        ? `Delete folder "${folder.name}"? Its ${itemCount} image(s) will be moved safely to "Visa Success Stories".`
        : `Delete folder "${folder.name}"?`;
    if (!confirm(msg)) return;

    try {
      const nextState = await deleteGalleryFolder(folder.id);
      setGalleryState(nextState);
      if (editingFolderId === folder.id) resetFolderForm();
      if (selectedFolderId === folder.id) setSelectedFolderId(DEFAULT_FOLDER_VISA_ID);
      if (filterFolderId === folder.id) setFilterFolderId("all");
      setStatusMsg({ type: "ok", text: `Folder "${folder.name}" deleted.` });
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to delete folder.",
      });
    }
  }

  async function handleToggleDefaultFolder(folderId: string) {
    try {
      const nextState = await toggleDefaultFolderVisibility(folderId);
      setGalleryState(nextState);
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to update folder visibility.",
      });
    }
  }

  // -------- Story / Image Handlers --------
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

  function resetStoryForm() {
    setEditingId(null);
    setName("");
    setFrom("");
    setVisa("");
    setDescription("");
    setImageSrc("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function startEditStory(story: SuccessStoryItem) {
    setEditingId(story.id);
    setSelectedFolderId(story.folderId || DEFAULT_FOLDER_VISA_ID);
    setName(story.name);
    setFrom(story.from);
    setVisa(story.visa);
    setDescription(story.description || "");
    setImageSrc(story.imageSrc);
    document.getElementById("admin-add-image-section")?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleStorySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setStatusMsg({ type: "err", text: "Please enter a title or student/client name." });
      return;
    }
    if (!imageSrc) {
      setStatusMsg({ type: "err", text: "Please upload an image or poster." });
      return;
    }

    setSavingStory(true);
    setStatusMsg(null);

    try {
      if (editingId) {
        const nextState = await updateGalleryStory(editingId, {
          folderId: selectedFolderId,
          name: name.trim(),
          from: from.trim(),
          visa: visa.trim(),
          description: description.trim(),
          imageSrc,
        });
        setGalleryState(nextState);
        setStatusMsg({ type: "ok", text: "Gallery image updated!" });
      } else {
        const { state } = await addGalleryStory({
          folderId: selectedFolderId,
          name: name.trim(),
          from: from.trim(),
          visa: visa.trim(),
          description: description.trim() || undefined,
          imageSrc,
        });
        setGalleryState(state);
        const folderLabel = folderMap.get(selectedFolderId)?.name || "Gallery";
        setStatusMsg({
          type: "ok",
          text: `Image saved globally to "${folderLabel}" and published live!`,
        });
      }
      resetStoryForm();
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save image.",
      });
    } finally {
      setSavingStory(false);
    }
  }

  async function handleDeleteStory(id: string) {
    if (!confirm("Delete this image from the gallery?")) return;
    try {
      const nextState = await deleteGalleryStory(id);
      setGalleryState(nextState);
      if (editingId === id) resetStoryForm();
      setStatusMsg({ type: "ok", text: "Image removed from gallery." });
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to delete image.",
      });
    }
  }

  async function handleToggleDefaultStory(defaultId: string) {
    try {
      const nextState = await toggleDefaultStoryVisibility(defaultId);
      setGalleryState(nextState);
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to update poster visibility.",
      });
    }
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

  const isSelectedVisaFolder = selectedFolderId === DEFAULT_FOLDER_VISA_ID;

  return (
    <AdminShell title="Gallery Folders, Images & Reviews">
      <div className="space-y-8">
        {/* Top Bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Manage Gallery Folders &amp; Images
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Create custom folders, pick a cover image, and upload images directly into any folder.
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

        {/* ================= SECTION 1: CREATE / MANAGE FOLDERS ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleFolderSubmit}
            className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingFolderId ? "Edit Gallery Folder" : "1. Create New Folder"}
              </h3>
              {editingFolderId && (
                <button
                  type="button"
                  onClick={resetFolderForm}
                  className="text-xs text-slate-500 hover:text-slate-800 underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Folder Name *
              </label>
              <input
                type="text"
                required
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="e.g. Office, Education Expo, Dubai Openings"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#e52928]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Folder Description (Optional)
              </label>
              <input
                type="text"
                value={folderDesc}
                onChange={(e) => setFolderDesc(e.target.value)}
                placeholder="Short subtitle shown when visitors open this folder"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#e52928]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Folder Cover Image (Optional)
              </label>
              <div
                onClick={() => folderCoverRef.current?.click()}
                className="cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-3.5 text-center hover:border-[#0a1e38] transition-colors"
              >
                {folderCover && !folderCoverCleared ? (
                  <div className="flex items-center gap-3 text-left">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={folderCover}
                      alt="Cover preview"
                      className="h-16 w-20 rounded-lg object-contain border border-slate-200 bg-white shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-800">Custom cover selected</p>
                      <p className="text-[11px] text-slate-500">Click to replace cover image</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 py-2">
                    Click to upload custom cover (or leave empty to auto-use first photo in folder)
                  </p>
                )}
                <input
                  ref={folderCoverRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFolderCoverPick}
                  className="hidden"
                />
              </div>
              {folderCover && !folderCoverCleared && (
                <button
                  type="button"
                  onClick={() => {
                    setFolderCover("");
                    setFolderCoverCleared(true);
                    if (folderCoverRef.current) folderCoverRef.current.value = "";
                  }}
                  className="mt-1.5 text-[11px] text-slate-500 hover:text-red-600 underline"
                >
                  Use auto cover from folder photos instead
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={savingFolder}
              className="w-full rounded-xl bg-[#0a1e38] hover:bg-[#143055] text-white font-bold py-2.5 px-4 text-sm transition-colors disabled:opacity-60"
            >
              {savingFolder
                ? "Saving Folder..."
                : editingFolderId
                  ? "Update Folder"
                  : "+ Create Folder"}
            </button>
          </form>

          {/* Existing Folders List */}
          <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Existing Folders ({galleryState.allFolders.length})
              </h3>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                {galleryState.storageMode === "server" ? "VPS Cloud Synced" : "Local Cache"}
              </span>
            </div>

            <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
              {galleryState.allFolders.map((folder) => {
                const count = countByFolder.get(folder.id) || 0;
                const cover = resolveFolderCover(folder, galleryState.allStories);
                const isHidden =
                  Boolean(folder.isDefault) &&
                  galleryState.hiddenDefaultFolderIds.includes(folder.id);

                return (
                  <div
                    key={folder.id}
                    className={`rounded-xl border p-3 flex items-center gap-3 ${
                      isHidden ? "bg-slate-100 border-slate-200 opacity-65" : "bg-slate-50/50 border-slate-200"
                    }`}
                  >
                    <div className="w-16 h-14 rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cover} alt={folder.name} className="w-full h-full object-contain p-0.5" />
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium">Empty</span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-900 truncate">{folder.name}</h4>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#0a1e38]/10 text-[#0a1e38] shrink-0">
                          {count}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        /gallery?folder={folder.id}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFolderId(folder.id);
                            setFilterFolderId(folder.id);
                            document
                              .getElementById("admin-add-image-section")
                              ?.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="text-emerald-700 hover:underline"
                        >
                          + Add Image Here
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditFolder(folder)}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                        {folder.isDefault ? (
                          <button
                            type="button"
                            onClick={() => handleToggleDefaultFolder(folder.id)}
                            className="text-[#e52928] hover:underline"
                          >
                            {isHidden ? "Restore" : "Hide"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDeleteFolder(folder)}
                            className="text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ================= SECTION 2: ADD / EDIT IMAGE IN FOLDER ================= */}
        <div id="admin-add-image-section" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleStorySubmit}
            className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? "Edit Gallery Image" : "2. Add Image to Folder"}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetStoryForm}
                  className="text-xs text-slate-500 hover:text-slate-800 underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {/* Folder Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Folder *
              </label>
              <select
                value={selectedFolderId}
                onChange={(e) => setSelectedFolderId(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#e52928]"
              >
                {galleryState.allFolders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({countByFolder.get(f.id) || 0} photos)
                  </option>
                ))}
              </select>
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
                      className="h-24 w-20 rounded-lg object-contain border border-slate-200 bg-white shrink-0"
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
                      Click to upload Image / Poster
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      JPG, PNG, or WEBP (stored on VPS &amp; visible to all visitors)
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
                  {isSelectedVisaFolder ? "Student / Client Name *" : "Title / Heading *"}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    isSelectedVisaFolder ? "e.g. Mrunal Patel" : "e.g. Job Requirement"
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#e52928]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isSelectedVisaFolder ? "Visa Badge" : "Country / Tag Badge (Optional)"}
                </label>
                <input
                  type="text"
                  value={visa}
                  onChange={(e) => setVisa(e.target.value)}
                  placeholder={isSelectedVisaFolder ? "e.g. UK Student Visa" : "e.g. CROATIA"}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#e52928]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isSelectedVisaFolder
                  ? "Location / University / Subtitle"
                  : "Location / Subtitle (Optional)"}
              </label>
              <input
                type="text"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                placeholder={
                  isSelectedVisaFolder
                    ? "e.g. Vadodara, Gujarat or Bangor University, UK"
                    : "e.g. Vadodara, Gujarat"
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#e52928]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Caption / Description (Optional)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write a short note, highlight, or requirement details..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#e52928]"
              />
            </div>

            <button
              type="submit"
              disabled={savingStory}
              className="w-full rounded-xl bg-[#e52928] hover:bg-[#c91e1d] text-white font-bold py-3 px-4 text-sm shadow-sm transition-colors disabled:opacity-60"
            >
              {savingStory
                ? "Saving Image..."
                : editingId
                  ? "Update Image"
                  : `Add Image to "${folderMap.get(selectedFolderId)?.name || "Folder"}"`}
            </button>
          </form>

          {/* Live Gallery Card Preview */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-1">
                Live Card Preview
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Inside folder:{" "}
                <strong className="text-[#0a1e38]">
                  {folderMap.get(selectedFolderId)?.name}
                </strong>
              </p>

              <div className="max-w-[280px] mx-auto bg-white rounded-2xl border border-gray-200 shadow-md overflow-hidden flex flex-col">
                <div className="relative aspect-[4/5] w-full bg-slate-50 flex items-center justify-center overflow-hidden">
                  {imageSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageSrc}
                      alt="Story preview"
                      className="w-full h-full object-contain p-1.5"
                    />
                  ) : (
                    <span className="text-xs text-slate-400 px-4 text-center">
                      Upload an image to preview how this card appears in the folder
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h4 className="text-base font-bold text-[#0a1e38]">
                    {name || (isSelectedVisaFolder ? "Student / Client Name" : "Image Title")}
                  </h4>
                  {from && <p className="mt-1 text-xs text-gray-500">{from}</p>}
                  {description && (
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">{description}</p>
                  )}
                  {visa && (
                    <div
                      className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                        isSelectedVisaFolder
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-[#0a1e38]/10 text-[#0a1e38]"
                      }`}
                    >
                      {isSelectedVisaFolder && !visa.toLowerCase().includes("approved")
                        ? `✓ ${visa} Approved`
                        : visa}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= SECTION 3: BROWSE / MANAGE IMAGES BY FOLDER ================= */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-bold text-slate-900">
              3. Images Inside Folders
            </h3>

            {/* Filter Pills */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFilterFolderId("all")}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  filterFolderId === "all"
                    ? "bg-[#0a1e38] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                All ({galleryState.allStories.length})
              </button>
              {galleryState.allFolders.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => setFilterFolderId(folder.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    filterFolderId === folder.id
                      ? "bg-[#e52928] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {folder.name} ({countByFolder.get(folder.id) || 0})
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading gallery items...</p>
          ) : (
            <div className="space-y-6">
              {/* Custom Uploaded Items */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Uploaded Images ({filteredCustomStories.length})
                </h4>
                {filteredCustomStories.length === 0 ? (
                  <p className="text-sm text-slate-500 py-2">
                    No uploaded images in this view yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredCustomStories.map((story) => {
                      const folderLabel =
                        folderMap.get(story.folderId || DEFAULT_FOLDER_VISA_ID)?.name ||
                        "Visa Success Stories";
                      return (
                        <div
                          key={story.id}
                          className="rounded-xl border border-slate-200 p-4 flex gap-3 items-start bg-slate-50/50"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={story.imageSrc}
                            alt={story.name}
                            className="w-20 h-24 object-contain rounded-lg border border-slate-200 bg-white shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="inline-block mb-1 px-2 py-0.5 text-[10px] font-bold bg-[#0a1e38]/10 text-[#0a1e38] rounded">
                              {folderLabel}
                            </span>
                            <h4 className="font-bold text-sm text-slate-900 truncate">
                              {story.name}
                            </h4>
                            {story.from && (
                              <p className="text-xs text-slate-500 truncate">{story.from}</p>
                            )}
                            {story.visa && (
                              <span className="inline-block mt-1 px-2 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 rounded-full">
                                {story.visa}
                              </span>
                            )}
                            <div className="mt-2.5 flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => startEditStory(story)}
                                className="text-xs font-semibold text-blue-600 hover:underline"
                              >
                                Edit / Move
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteStory(story.id)}
                                className="text-xs font-semibold text-red-600 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Built-In Visa Success Stories */}
              {showBuiltInVisaPosters && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                    Built-In Posters in &ldquo;Visa Success Stories&rdquo; ({DEFAULT_STORIES.length})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {DEFAULT_STORIES.map((story) => {
                      const isHidden = galleryState.hiddenDefaultIds.includes(story.id);
                      return (
                        <div
                          key={story.id}
                          className={`rounded-xl border p-3 flex items-center gap-3 ${
                            isHidden
                              ? "border-slate-200 bg-slate-100 opacity-60"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={story.imageSrc}
                            alt={story.name}
                            className="w-14 h-16 object-contain rounded-lg border border-slate-200 bg-slate-50 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-slate-900 truncate">
                              {story.name}
                            </div>
                            <div className="text-xs text-slate-500 truncate">{story.visa}</div>
                            <button
                              type="button"
                              onClick={() => handleToggleDefaultStory(story.id)}
                              className="mt-1 text-xs font-semibold text-[#e52928] hover:underline"
                            >
                              {isHidden ? "Restore to Folder" : "Hide from Folder"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ================= SECTION 4: GOOGLE REVIEWS LIVE SYNC ================= */}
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
                Or set <code>GOOGLE_PLACES_API_KEY</code> in Vercel environment variables.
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
