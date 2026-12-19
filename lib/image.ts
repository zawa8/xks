// browser side: shrink + re-encode a photo before upload (also removes exif/gps data)
export const MAX_BYTES = 1_800_000;

export type Prepared = { blob: Blob; width: number; height: number; url: string };

function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("could not read this photo"));
    };
    img.src = url;
  });
}

function draw(img: HTMLImageElement, w: number, h: number, opaque: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("this browser cannot process photos");
  if (opaque) {
    ctx.fillStyle = "#ffffff"; // jpeg has no transparency
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(img, 0, 0, w, h);
  return c;
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob | null>((resolve) => c.toBlob(resolve, type, q));

export async function prepareImage(file: File): Promise<Prepared> {
  if (file.type !== "image/jpeg" && file.type !== "image/png") throw new Error("only jpg and png photos");
  const img = await loadImage(file);
  const png = file.type === "image/png";
  for (const [max, q] of [[1600, 0.85], [1280, 0.75], [1000, 0.7]] as const) {
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    let blob: Blob | null = null;
    if (png) blob = await toBlob(draw(img, w, h, false), "image/png");
    if (!blob || blob.size > MAX_BYTES) blob = await toBlob(draw(img, w, h, true), "image/jpeg", q);
    if (blob && blob.size <= MAX_BYTES) return { blob, width: w, height: h, url: URL.createObjectURL(blob) };
  }
  throw new Error("this photo is too big");
}

export async function uploadImage(p: Prepared): Promise<string> {
  const r = await fetch(`/api/images?w=${p.width}&h=${p.height}`, {
    method: "POST",
    headers: { "content-type": p.blob.type, "x-requested-with": "xks" },
    body: p.blob,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "could not upload photo");
  return d.id as string;
}
