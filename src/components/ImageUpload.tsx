"use client";

import { useState } from "react";

import { supabase } from "@/lib/supabase";

/** Uploads a photo to the public `content` bucket and returns its public URL via onUploaded. */
const DEFAULT_ACCEPT = ["image/jpeg", "image/png", "image/webp"];
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

export function ImageUpload({ folder, onUploaded, accept = DEFAULT_ACCEPT, maxMb = 2, label = "Upload photo" }: {
  folder: string; onUploaded: (url: string) => void; accept?: string[]; maxMb?: number; label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!accept.includes(file.type)) return setError(`Use a ${accept.map((t) => (EXT[t] ?? t).toUpperCase()).join(", ")} file.`);
    if (file.size > maxMb * 1024 * 1024) return setError(`File must be under ${maxMb} MB.`);
    setBusy(true);
    setError(null);
    const ext = EXT[file.type] ?? "jpg";
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from("content").upload(path, file, { contentType: file.type });
    setBusy(false);
    if (error) return setError(error.message);
    onUploaded(supabase.storage.from("content").getPublicUrl(path).data.publicUrl);
  };

  return (
    <div className="space-y-1">
      <label className="inline-block cursor-pointer rounded-full border border-line bg-background px-4 py-1.5 text-xs font-semibold hover:border-forest">
        {busy ? "Uploading…" : label}
        <input type="file" accept={accept.join(",")} className="hidden" disabled={busy} onChange={(e) => void pick(e)} />
      </label>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
