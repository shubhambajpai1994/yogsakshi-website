/**
 * Image helpers for admin uploads (ported from the live `blogImageUpload` and
 * `imageSizeWarnings` chunks). Photos are decoded, downsized to ≤ 2000 px and
 * re-encoded (WebP when the browser can) until they are ≤ 2 MB, so the Apps
 * Script upload (base64 in a JSON body) stays small.
 */

export const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/webp';
const ACCEPTED = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_INPUT_BYTES = 40 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 2 * 1024 * 1024;
const MAX_EDGE = 2000;
const MAX_PIXELS = 60_000_000;
const QUALITIES = [0.82, 0.72, 0.62, 0.52];

export interface ImageSpec {
  width: number;
  height: number;
  /** "3:2", "about 16:10" */
  ratio: string;
  /** true when the site crops the image to fill its frame */
  cropped?: boolean;
  /** cut-out that must have transparency */
  mustBeTransparent?: boolean;
  /** square icon ≥ 512 */
  icon?: boolean;
}

interface Decoded {
  width: number;
  height: number;
  source: CanvasImageSource;
  close: () => void;
}

async function decode(file: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { width: bmp.width, height: bmp.height, source: bmp, close: () => bmp.close() };
    } catch {
      /* fall back to <img> */
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('The image could not be opened. Choose a valid JPEG, PNG or WebP photo.'));
      img.src = url;
    });
    return { width: img.naturalWidth, height: img.naturalHeight, source: img, close: () => URL.revokeObjectURL(url) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export interface PreparedImage {
  file: File;
  width: number;
  height: number;
  /** true when the original had transparent pixels (kept as WebP/PNG) */
  transparent: boolean;
  /** original pixel size */
  originalWidth: number;
  originalHeight: number;
}

/**
 * Validate + shrink a chosen image. Throws an Error with a user-facing message.
 * `keepPng` keeps PNG output for transparent cut-outs when WebP is unavailable.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  if (!ACCEPTED.has(file.type)) throw new Error('Choose a JPEG, PNG or WebP image. Other formats are not supported.');
  if (file.size === 0 || file.size > MAX_INPUT_BYTES) {
    throw new Error('Choose a photo smaller than 40 MB. Export a smaller copy of this image and try again.');
  }
  let d: Decoded;
  try {
    d = await decode(file);
  } catch {
    throw new Error('The image could not be opened. Choose a valid JPEG, PNG or WebP photo.');
  }
  try {
    if (!Number.isFinite(d.width) || !Number.isFinite(d.height) || d.width <= 0 || d.height <= 0 || d.width * d.height > MAX_PIXELS) {
      throw new Error('This photo has unsupported dimensions. Export a smaller copy and try again.');
    }
    const transparent = file.type !== 'image/jpeg' && (await hasTransparencySource(d.source, d.width, d.height));
    const base = Math.min(1, MAX_EDGE / Math.max(d.width, d.height));
    // Small enough already and no resize needed → upload as is (keeps exact pixels, e.g. icons).
    if (base === 1 && file.size <= MAX_OUTPUT_BYTES) {
      return { file, width: d.width, height: d.height, transparent, originalWidth: d.width, originalHeight: d.height };
    }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Your browser could not prepare the image. Try a smaller photo or another browser.');
    for (const [i, q] of QUALITIES.entries()) {
      const scale = base * 0.8 ** i;
      canvas.width = Math.max(1, Math.round(d.width * scale));
      canvas.height = Math.max(1, Math.round(d.height * scale));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(d.source, 0, 0, canvas.width, canvas.height);
      let blob = await encode(canvas, 'image/webp', q);
      if (blob && blob.type !== 'image/webp') {
        const fallback = transparent || file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        blob = await encode(canvas, fallback, q);
        if (blob && blob.type !== fallback) blob = null;
      }
      if (!blob) throw new Error('Your browser could not prepare the image. Try a smaller photo or another browser.');
      if (blob.size > 0 && blob.size <= MAX_OUTPUT_BYTES) {
        const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
        const name = `${file.name.replace(/\.[^.]+$/, '') || 'image'}.${ext}`;
        return {
          file: new File([blob], name, { type: blob.type, lastModified: file.lastModified }),
          width: canvas.width,
          height: canvas.height,
          transparent,
          originalWidth: d.width,
          originalHeight: d.height,
        };
      }
    }
    throw new Error('The image is still too large to upload. Export a smaller photo and try again.');
  } finally {
    d.close();
  }
}

async function hasTransparencySource(source: CanvasImageSource, w: number, h: number): Promise<boolean> {
  const scale = Math.min(1, 256 / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  try {
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  } catch {
    return false;
  }
  return false;
}

/** Live `imageSizeWarnings`: shape and resolution warnings (non-blocking). */
export function imageSizeWarnings(size: { width: number; height: number }, spec: ImageSpec): string[] {
  const out: string[] = [];
  const want = spec.width / spec.height;
  const got = size.width / size.height;
  if (Math.abs(got - want) / want > 0.05) {
    out.push(
      spec.cropped
        ? `This image is ${size.width} × ${size.height}px, which is not ${spec.ratio}. It will be cropped to fill the frame, so check that nothing important is cut off.`
        : `This image is ${size.width} × ${size.height}px, which is not ${spec.ratio}. It will still be shown whole, with empty bands at the sides or top and bottom.`,
    );
  }
  if (size.width < spec.width || size.height < spec.height) {
    out.push(`This image is smaller than ${spec.width} × ${spec.height}px and may look blurry on sharp screens.`);
  }
  return out;
}

/** Blocking problems (transparency / icon rules). */
export function imageBlockers(img: PreparedImage, spec: ImageSpec): string[] {
  const out: string[] = [];
  if (spec.mustBeTransparent && !img.transparent) out.push('This image has no transparent background, so it would show as a rectangle.');
  if (spec.icon) {
    if (img.originalWidth !== img.originalHeight) out.push(`This image is ${img.originalWidth} × ${img.originalHeight}px. The icon must be square.`);
    else if (img.originalWidth < 512) out.push(`This image is ${img.originalWidth} × ${img.originalHeight}px. The icon must be at least 512 × 512px.`);
  }
  return out;
}
