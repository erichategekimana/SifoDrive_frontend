/**
 * SifoDrive — Automatic Client-Side Media Compression Utility
 * ============================================================
 * Compresses and resizes image uploads before they leave the browser,
 * preventing oversized RGBA PNGs or raw camera files from bloating
 * storage, platform-config.json, or mobile page loads.
 */

export interface ImageCompressionOptions {
  maxDimension?: number;
  quality?: number;
  /** Keep alpha channel (uses WebP or PNG instead of JPEG). */
  preserveAlpha?: boolean;
  /** Skip re-encoding if already smaller than this byte threshold (unless mime/name mismatch). */
  skipBelowBytes?: number;
}

export interface CompressedDataUrlResult {
  dataUrl: string;
  mimeType: string;
  extension: string;
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
}

let cachedWebpSupport: boolean | null = null;

function supportsWebpEncoding(): boolean {
  if (cachedWebpSupport !== null) return cachedWebpSupport;
  if (typeof document === 'undefined') {
    cachedWebpSupport = false;
    return false;
  }
  try {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    cachedWebpSupport = c.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    cachedWebpSupport = false;
  }
  return cachedWebpSupport;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const b64Len = dataUrl.length - (commaIdx + 1);
  return Math.round((b64Len * 3) / 4);
}

function extractMimeType(dataUrl: string): string {
  const match = dataUrl.match(/^data:([^;]+);base64,/i);
  return match ? match[1].toLowerCase() : '';
}

export function replaceFileExtension(filename: string, newExt: string): string {
  const cleanExt = newExt.startsWith('.') ? newExt : `.${newExt}`;
  if (!filename) return `upload${cleanExt}`;
  if (/\.[^/.]+$/.test(filename)) {
    return filename.replace(/\.[^/.]+$/, cleanExt);
  }
  return `${filename}${cleanExt}`;
}

/**
 * Compresses any raster image data URL (PNG/JPEG/WebP/AVIF) to an optimized
 * WebP (or JPEG fallback). Leaves SVG, GIF, and non-image data URLs untouched.
 */
export async function compressImageDataUrl(
  dataUrl: string,
  options: ImageCompressionOptions = {}
): Promise<CompressedDataUrlResult> {
  const mimeType = extractMimeType(dataUrl);
  const originalBytes = estimateDataUrlBytes(dataUrl);

  // Leave non-image, SVG, and animated GIF untouched
  if (
    !mimeType.startsWith('image/') ||
    mimeType === 'image/svg+xml' ||
    mimeType === 'image/gif'
  ) {
    const ext = mimeType === 'image/svg+xml' ? 'svg' : mimeType === 'image/gif' ? 'gif' : '';
    return {
      dataUrl,
      mimeType,
      extension: ext,
      width: 0,
      height: 0,
      originalBytes,
      compressedBytes: originalBytes,
    };
  }

  const maxDimension = options.maxDimension ?? 1440;
  const quality = options.quality ?? 0.8;
  const preserveAlpha = options.preserveAlpha ?? false;
  const skipBelowBytes = options.skipBelowBytes ?? 45 * 1024;

  // Already compact WebP or JPEG
  if (
    originalBytes <= skipBelowBytes &&
    (mimeType === 'image/webp' || (mimeType === 'image/jpeg' && !preserveAlpha))
  ) {
    return {
      dataUrl,
      mimeType,
      extension: mimeType === 'image/webp' ? 'webp' : 'jpg',
      width: 0,
      height: 0,
      originalBytes,
      compressedBytes: originalBytes,
    };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => {
      // Fail open to original data URL if browser cannot decode
      resolve({
        dataUrl,
        mimeType,
        extension: mimeType === 'image/png' ? 'png' : 'jpg',
        width: 0,
        height: 0,
        originalBytes,
        compressedBytes: originalBytes,
      });
    };
    img.onload = () => {
      const origW = img.naturalWidth || img.width;
      const origH = img.naturalHeight || img.height;

      const scale = Math.min(1, maxDimension / Math.max(origW, origH, 1));
      const targetW = Math.max(1, Math.round(origW * scale));
      const targetH = Math.max(1, Math.round(origH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          dataUrl,
          mimeType,
          extension: mimeType === 'image/png' ? 'png' : 'jpg',
          width: origW,
          height: origH,
          originalBytes,
          compressedBytes: originalBytes,
        });
        return;
      }

      const canWebp = supportsWebpEncoding();
      let targetMime: string;
      let targetExt: string;

      if (canWebp) {
        targetMime = 'image/webp';
        targetExt = 'webp';
      } else if (preserveAlpha && mimeType === 'image/png') {
        targetMime = 'image/png';
        targetExt = 'png';
      } else {
        targetMime = 'image/jpeg';
        targetExt = 'jpg';
        // Fill white backdrop when flattening alpha to JPEG
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
      }

      ctx.drawImage(img, 0, 0, targetW, targetH);
      const outDataUrl = canvas.toDataURL(targetMime, quality);
      const outBytes = estimateDataUrlBytes(outDataUrl);

      // Keep original only if it was already smaller AND not an oversized PNG misnamed case
      if (outBytes >= originalBytes && mimeType !== 'image/png') {
        resolve({
          dataUrl,
          mimeType,
          extension: mimeType === 'image/webp' ? 'webp' : 'jpg',
          width: origW,
          height: origH,
          originalBytes,
          compressedBytes: originalBytes,
        });
        return;
      }

      resolve({
        dataUrl: outDataUrl,
        mimeType: targetMime,
        extension: targetExt,
        width: targetW,
        height: targetH,
        originalBytes,
        compressedBytes: outBytes,
      });
    };
    img.src = dataUrl;
  });
}
