// Browser upload that always finishes: phone photos are made smaller first, slow or broken connections
// time out with a clear message, and server errors are returned as text instead of leaving "Uploading…" on screen.
const MAX_SIDE = 2200;

function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || /svg|gif/.test(file.type) || file.size < 900 * 1024) return Promise.resolve(file);
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file); const img = new Image();
    let ended = false;
    const end = (f: File) => { if (ended) return; ended = true; clearTimeout(t); URL.revokeObjectURL(url); resolve(f); };
    const t = setTimeout(() => end(file), 15000); // cannot be read on this phone: send the original
    img.onerror = () => end(file);
    img.onload = () => {
      try {
        const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        const x = c.getContext("2d"); if (!x || !c.width || !c.height) return end(file);
        x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => end(b && b.size < file.size ? new File([b], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }) : file), "image/jpeg", 0.85);
      } catch { end(file); }
    };
    img.src = url;
  });
}

export async function uploadFile(endpoint: string, file: File, compress = false): Promise<{ key?: string; url?: string; error?: string }> {
  const f = compress ? await shrink(file) : file;
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), f.size > 3 * 1024 * 1024 ? 240000 : 90000);
  try {
    const fd = new FormData(); fd.append("file", f);
    const r = await fetch(endpoint, { method: "POST", body: fd, signal: ctl.signal });
    const d = (await r.json().catch(() => null)) as { key?: string; url?: string; error?: string } | null;
    if (r.ok && (d?.key || d?.url)) return d!;
    return { error: d?.error || (r.status === 413 ? "The file is too large" : `Upload failed (${r.status}) — please try again`) };
  } catch {
    return { error: ctl.signal.aborted ? "Upload took too long — check the signal and try again" : "Upload failed — check the internet connection and try again" };
  } finally { clearTimeout(t); }
}
