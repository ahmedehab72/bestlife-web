"use client";

import { useState } from "react";

import { supabase } from "@/lib/supabase";

/** Uploads a photo to the public `content` bucket and returns its public URL via onUploaded. */
export function ImageUpload({ folder, onUploaded }: { folder: string; onUploaded: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setError("Use a JPG, PNG or WebP image.");
    if (file.size > 2 * 1024 * 1024) return setError("Image must be under 2 MB.");
    setBusy(true);
    setError(null);
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from("content").upload(path, file, { contentType: file.type });
    setBusy(false);
    if (error) return setError(error.message);
    onUploaded(supabase.storage.from("content").getPublicUrl(path).data.publicUrl);
  };

  return (
    <div className="space-y-1">
      <label className="inline-block cursor-pointer rounded-full border border-line bg-background px-4 py-1.5 text-xs font-semibold hover:border-forest">
        {busy ? "Uploading…" : "Upload photo"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={busy} onChange={(e) => void pick(e)} />
      </label>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
