import { useRef, useState, type ChangeEvent } from "react";
import { useHub } from "../lib/hub";
import type { Member } from "../lib/types";

export const avatarUrl = (slug: string, version?: number | null) => (version ? `/api/members/${encodeURIComponent(slug)}/avatar?v=${version}` : null);

/**
 * A member's profile picture, or their initials when they haven't uploaded one.
 * Pass `slug` (and optionally `fallback` initials) when you don't have the Member object.
 */
export function Avatar({ m, slug, fallback, className = "av" }: { m?: Pick<Member, "slug" | "initials" | "avatarVersion">; slug?: string; fallback?: string; className?: string }) {
  const { members } = useHub();
  const mem = m ?? (slug ? members.find(x => x.slug === slug) : undefined);
  const url = mem ? avatarUrl(mem.slug, mem.avatarVersion) : null;
  const [broken, setBroken] = useState(false);
  const text = mem?.initials ?? fallback ?? "?";
  return (
    <span className={className + (url && !broken ? " hasphoto" : "")}>
      {url && !broken ? <img src={url} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} /> : text}
    </span>
  );
}

/** Crop to a centred square and shrink to 256×256 in the browser, so uploads are small (~20–40 KB). */
async function prepare(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error("That file couldn't be opened as an image."); });
  const side = Math.min(bmp.width, bmp.height), size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  bmp.close();
  const blob = await new Promise<Blob | null>(r => c.toBlob(r, "image/webp", 0.85));
  if (blob && blob.type === "image/webp") return blob;
  return new Promise<Blob>((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error("Couldn't prepare the photo."))), "image/jpeg", 0.85));
}

/** Change / remove photo controls, shown on your own page. */
export function PhotoControls({ member }: { member: Member }) {
  const { uploadAvatar, removeAvatar } = useHub();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setMsg({ ok: false, text: "Pick an image file (JPEG, PNG, WebP or a phone photo)." });
    if (file.size > 25 * 1024 * 1024) return setMsg({ ok: false, text: "That photo is over 25 MB. Pick a smaller one." });
    setBusy(true); setMsg(null);
    try {
      await uploadAvatar(await prepare(file));
      setMsg({ ok: true, text: "Photo updated. Everyone sees it now." });
    } catch (x) {
      setMsg({ ok: false, text: x instanceof Error ? x.message : "Couldn't upload that photo." });
    } finally { setBusy(false); }
  };

  return (
    <div className="photoctl">
      <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
      <button type="button" className="linkbtn" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Uploading…" : member.avatarVersion ? "Change photo" : "Add a photo"}
      </button>
      {member.avatarVersion && !busy ? (
        <button type="button" className="linkbtn danger" onClick={() => { if (confirm("Remove your photo and go back to initials?")) void removeAvatar().then(() => setMsg({ ok: true, text: "Photo removed." })).catch(x => setMsg({ ok: false, text: x instanceof Error ? x.message : "Couldn't remove it." })); }}>Remove</button>
      ) : null}
      {msg ? <span className={msg.ok ? "okmsg" : "err"} role="status">{msg.text}</span> : null}
    </div>
  );
}
