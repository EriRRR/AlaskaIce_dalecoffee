export type ImageOptimizationProfile = 'drink' | 'post' | 'gallery' | 'banner';

export interface OptimizedImageResult {
  dataUrl: string;
  originalBytes: number;
  optimizedBytes: number;
  width: number;
  height: number;
  format: 'webp' | 'jpeg';
}

const PROFILE_MAX_DIMENSION: Record<ImageOptimizationProfile, number> = {
  drink: 720,
  post: 900,
  gallery: 960,
  banner: 1200,
};

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.round((b64.length * 3) / 4);
}

async function decodeImageSource(sourceUrl: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    img.src = sourceUrl;
  });
}

function encodeCanvasOptimized(
  bitmap: HTMLImageElement,
  maxDimension: number,
  initialQuality = 0.82
): { dataUrl: string; width: number; height: number; format: 'webp' | 'jpeg' } {
  let width = bitmap.naturalWidth || bitmap.width;
  let height = bitmap.naturalHeight || bitmap.height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('El navegador no pudo procesar la imagen.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  let quality = initialQuality;
  let mime: 'image/webp' | 'image/jpeg' = 'image/webp';
  let dataUrl = canvas.toDataURL(mime, quality);

  // Fallback to JPEG if browser lacks WebP canvas encoder
  if (!dataUrl.startsWith('data:image/webp')) {
    mime = 'image/jpeg';
    dataUrl = canvas.toDataURL(mime, quality);
  }

  // Keep encoded output lightweight and safely under Firestore limits
  while (dataUrl.length > 260000 && quality > 0.36) {
    quality = Math.max(0.36, quality - 0.1);
    dataUrl = canvas.toDataURL(mime, quality);
  }

  if (dataUrl.length > 350000) {
    throw new Error(
      'La imagen sigue siendo muy pesada tras comprimir. Usa una foto con menor detalle.'
    );
  }

  return {
    dataUrl,
    width: canvas.width,
    height: canvas.height,
    format: mime === 'image/webp' ? 'webp' : 'jpeg',
  };
}

export async function compressImageFileDetailed(
  file: File,
  profile: ImageOptimizationProfile = 'gallery'
): Promise<OptimizedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (JPG, PNG, WebP o HEIC).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const bitmap = await decodeImageSource(objectUrl);
    const maxDimension = PROFILE_MAX_DIMENSION[profile];
    const encoded = encodeCanvasOptimized(bitmap, maxDimension, 0.82);

    return {
      dataUrl: encoded.dataUrl,
      originalBytes: file.size,
      optimizedBytes: estimateBase64Bytes(encoded.dataUrl),
      width: encoded.width,
      height: encoded.height,
      format: encoded.format,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressImageFile(
  file: File,
  profile: ImageOptimizationProfile = 'gallery'
): Promise<string> {
  const result = await compressImageFileDetailed(file, profile);
  return result.dataUrl;
}

export async function optimizeImageFromUrl(
  rawUrl: string,
  profile: ImageOptimizationProfile = 'gallery'
): Promise<{
  src: string;
  optimized: boolean;
  summary?: string;
}> {
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('https://')) {
    throw new Error('La URL de imagen debe comenzar con https://');
  }

  try {
    const response = await fetch(trimmed, { mode: 'cors' });
    if (!response.ok) {
      return { src: trimmed, optimized: false };
    }
    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) {
      return { src: trimmed, optimized: false };
    }

    const file = new File([blob], 'remote-image', { type: blob.type });
    const result = await compressImageFileDetailed(file, profile);
    return {
      src: result.dataUrl,
      optimized: true,
      summary: `Optimizada a ${result.format.toUpperCase()} (${result.width}×${result.height}): ${formatBytes(result.originalBytes)} → ${formatBytes(result.optimizedBytes)}`,
    };
  } catch {
    // External host blocks CORS reads; keep valid https:// URL intact
    return { src: trimmed, optimized: false };
  }
}
