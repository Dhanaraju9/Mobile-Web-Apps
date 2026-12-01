/**
 * Client-side local image compression & persistent server upload helper.
 * Uploads to `/api/upload-image` (returns `/uploads/images/...`) with safe
 * compressed DataURL fallback when offline.
 */

export interface UploadedImageResult {
  imageUrl: string;
  fileName: string;
  fileSizeBytes: number;
  uploadedToServer: boolean;
}

export interface UploadImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        resolve(ev.target.result);
      } else {
        reject(new Error('Could not read selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file from device storage.'));
    reader.readAsDataURL(file);
  });
}

function compressImageDataUrl(
  rawDataUrl: string,
  mimeType: string,
  maxWidth: number,
  maxHeight: number,
  quality: number
): Promise<string> {
  if (mimeType === 'image/svg+xml' || mimeType === 'image/gif') {
    return Promise.resolve(rawDataUrl);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let width = img.width || maxWidth;
      let height = img.height || maxHeight;

      if (width > maxWidth || height > maxHeight) {
        if (width / height > maxWidth / maxHeight) {
          height = Math.max(1, Math.round((height * maxWidth) / width));
          width = maxWidth;
        } else {
          width = Math.max(1, Math.round((width * maxHeight) / height));
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const outputMime =
        mimeType === 'image/png'
          ? 'image/png'
          : mimeType === 'image/webp'
            ? 'image/webp'
            : 'image/jpeg';

      try {
        const result =
          outputMime === 'image/png'
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL(outputMime, quality);
        resolve(result || rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export async function uploadLocalImageFile(
  file: File,
  options: UploadImageOptions = {}
): Promise<UploadedImageResult> {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (.png, .jpg, .jpeg, .webp, .gif, or .svg).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image file is too large (max 15 MB).');
  }

  const maxWidth = options.maxWidth ?? 1280;
  const maxHeight = options.maxHeight ?? 720;
  const quality = options.quality ?? 0.86;

  const rawDataUrl = await readFileAsDataUrl(file);
  const optimizedDataUrl = await compressImageDataUrl(rawDataUrl, file.type, maxWidth, maxHeight, quality);

  try {
    const response = await fetch('/api/upload-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type,
        base64Data: optimizedDataUrl,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data?.imageUrl) {
        return {
          imageUrl: String(data.imageUrl),
          fileName: String(data.fileName || file.name),
          fileSizeBytes: Number(data.fileSizeBytes || file.size),
          uploadedToServer: true,
        };
      }
    }
  } catch {
    // Fall back to optimized local DataURL when backend upload is unavailable
  }

  return {
    imageUrl: optimizedDataUrl,
    fileName: file.name,
    fileSizeBytes: file.size,
    uploadedToServer: false,
  };
}
