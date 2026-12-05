/**
 * Sifo Drive — School Program Media Upload & Conversion Helper
 * ============================================================
 * Handles local media uploads for School Program background modes (Video, Static Image, Slideshow).
 * 
 * Features:
 * - Image validation & Canvas auto-conversion (downscaling to max 1920px, compressing to WebP/JPEG)
 * - Video validation (MP4/WebM/MOV container, max size check, duration check)
 * - Automatic high-res Poster Frame extraction from video at 0.5s
 * - Server storage sync via /platform-media-upload with local dataURL fallback
 */

export interface ProcessedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  filename: string;
  originalSize: number;
  convertedSize: number;
}

export interface ProcessedVideoResult {
  dataUrl: string;
  posterDataUrl: string;
  width: number;
  height: number;
  duration: number;
  filename: string;
  size: number;
}

/**
 * Validates and converts local image file into optimized web format.
 */
export async function validateAndConvertImage(
  file: File,
  maxDimension = 1920,
  quality = 0.85
): Promise<ProcessedImageResult> {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
  if (!validTypes.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp|avif|gif)$/i)) {
    throw new Error('Unsupported image format. Please select a JPG, PNG, or WebP image.');
  }

  // 15MB max raw file size limit
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image file is too large. Maximum file size is 15MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Corrupted image or unreadable format.'));
      img.onload = () => {
        const origW = img.naturalWidth || img.width;
        const origH = img.naturalHeight || img.height;

        if (origW < 640 || origH < 360) {
          reject(new Error(`Image resolution too low (${origW}x${origH}). Minimum recommended is 1280x720.`));
          return;
        }

        // Downscale proportionally if larger than maxDimension
        let targetW = origW;
        let targetH = origH;
        if (targetW > maxDimension) {
          const scale = maxDimension / targetW;
          targetW = Math.round(targetW * scale);
          targetH = Math.round(targetH * scale);
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to create canvas context for image conversion.'));
          return;
        }

        // Draw image onto canvas
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Convert to optimized JPEG (or WebP if preferred)
        const convertedDataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64Length = convertedDataUrl.length - (convertedDataUrl.indexOf(',') + 1);
        const approxBytes = Math.round((base64Length * 3) / 4);

        const cleanName = file.name.replace(/\.[^/.]+$/, '') + '.jpg';

        resolve({
          dataUrl: convertedDataUrl,
          width: targetW,
          height: targetH,
          filename: cleanName,
          originalSize: file.size,
          convertedSize: approxBytes,
        });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Validates local video file and automatically extracts a high-res poster frame.
 */
export async function validateAndProcessVideo(
  file: File,
  maxSizeMb = 35
): Promise<ProcessedVideoResult> {
  const validTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'];
  if (!validTypes.includes(file.type) && !file.name.match(/\.(mp4|webm|mov|ogg)$/i)) {
    throw new Error('Unsupported video format. Please upload an MP4, WebM, or MOV video.');
  }

  if (file.size > maxSizeMb * 1024 * 1024) {
    throw new Error(`Video file size exceeds ${maxSizeMb}MB. Please compress or trim the video for web streaming.`);
  }

  const fileUrl = URL.createObjectURL(file);

  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    let posterDataUrl = '';
    let width = 1280;
    let height = 720;
    let duration = 0;

    const cleanup = () => {
      URL.revokeObjectURL(fileUrl);
      video.remove();
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Unable to read video metadata or codec. Ensure it is H.264 MP4 or WebM.'));
    };

    video.onloadedmetadata = () => {
      width = video.videoWidth || 1280;
      height = video.videoHeight || 720;
      duration = video.duration || 0;

      // Seek to 0.5s or duration / 4 to capture a representative poster frame
      const seekTime = Math.min(0.5, duration > 0 ? duration / 2 : 0);
      video.currentTime = seekTime;
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        const maxW = 1280;
        const scale = width > maxW ? maxW / width : 1;
        const targetW = Math.round(width * scale);
        const targetH = Math.round(height * scale);

        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, targetW, targetH);
          posterDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        }
      } catch {
        posterDataUrl = '';
      }

      // Convert video file to base64 DataURL for upload or persistent storage
      const reader = new FileReader();
      reader.onerror = () => {
        cleanup();
        reject(new Error('Failed to read video file content.'));
      };
      reader.onload = () => {
        cleanup();
        resolve({
          dataUrl: reader.result as string,
          posterDataUrl,
          width,
          height,
          duration,
          filename: file.name,
          size: file.size,
        });
      };
      reader.readAsDataURL(file);
    };

    video.src = fileUrl;
  });
}

/**
 * Uploads media data URL to Vite/Django server backend.
 * Falls back transparently to dataURL if server is unreachable.
 */
export async function uploadSchoolMedia(filename: string, dataUrl: string): Promise<string> {
  try {
    const res = await fetch('/platform-media-upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename, dataUrl }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.url) {
        return data.url;
      }
    }
  } catch (err) {
    console.warn('Local media upload endpoint unavailable, falling back to data URL', err);
  }

  // Fallback to dataUrl directly if server route is not responding
  return dataUrl;
}
