export type CropPixels = { x: number; y: number; width: number; height: number };

/** Fit a cropped region inside maxDim while keeping its aspect ratio. */
export function outputSize(width: number, height: number, maxDim = 1200): { width: number; height: number } {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const scale = Math.min(1, maxDim / Math.max(safeW, safeH));
  return { width: Math.max(1, Math.round(safeW * scale)), height: Math.max(1, Math.round(safeH * scale)) };
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That file couldn't be read as a photo."));
    reader.readAsDataURL(file);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That file couldn't be read as a photo."));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function encodeCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  let blob = await canvasToBlob(canvas, "image/webp", 0.82);
  if (!blob || blob.type !== "image/webp") blob = await canvasToBlob(canvas, "image/jpeg", 0.84);
  if (!blob) throw new Error("That photo couldn't be prepared. Try another one.");
  return blob;
}

/** Draw a cropped region to a canvas, downscale it and encode it (WebP with JPEG fallback). */
export async function cropToBlob(imageSrc: string, crop: CropPixels, maxDim = 1200): Promise<Blob> {
  const img = await loadImage(imageSrc);
  const out = outputSize(crop.width, crop.height, maxDim);
  const canvas = document.createElement("canvas");
  canvas.width = out.width;
  canvas.height = out.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser couldn't prepare this photo.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height);
  return encodeCanvas(canvas);
}

/** Downscale a whole image, dropping EXIF/GPS metadata by re-encoding. */
export async function downscaleToBlob(file: File, maxDim = 1200): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const out = outputSize(img.naturalWidth || img.width, img.naturalHeight || img.height, maxDim);
    const canvas = document.createElement("canvas");
    canvas.width = out.width;
    canvas.height = out.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser couldn't prepare this photo.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await encodeCanvas(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const MAX_PHOTOS = 6;
export const MAX_UPLOAD_BYTES = 30 * 1024 * 1024;
export const PHOTO_MAX_DIM = 1200;
