import { resolveHeroCutoutImage } from '../data/menu';

const cutoutMemoryCache = new Map<string, string>();

function isKnownPreCutout(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return true;
  if (trimmed.includes('-cutout.')) return true;
  const mapped = resolveHeroCutoutImage(trimmed);
  return mapped.includes('-cutout.');
}

function loadImageForCutout(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar la imagen para recortar.'));
    img.src = src;
  });
}

function encodeSquareCutout(
  srcCanvas: HTMLCanvasElement,
  alphaData: Uint8ClampedArray,
  rgbData: Uint8ClampedArray,
  width: number,
  height: number
): string {
  // Find tight bounding box of non-transparent subject
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = alphaData[y * width + x];
      if (a > 18) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  // Write processed RGBA back onto srcCanvas
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) throw new Error('Canvas 2D no disponible.');
  const imgData = srcCtx.createImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    const a = alphaData[i];
    imgData.data[i * 4] = rgbData[i * 4];
    imgData.data[i * 4 + 1] = rgbData[i * 4 + 1];
    imgData.data[i * 4 + 2] = rgbData[i * 4 + 2];
    imgData.data[i * 4 + 3] = a;
  }
  srcCtx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = width - 1;
    maxY = height - 1;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const outSize = 680;
  const innerSize = 620;
  const scale = Math.min(innerSize / cropW, innerSize / cropH);
  const drawW = Math.max(1, Math.round(cropW * scale));
  const drawH = Math.max(1, Math.round(cropH * scale));
  const dx = Math.round((outSize - drawW) / 2);
  const dy = Math.round((outSize - drawH) / 2);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outSize;
  outCanvas.height = outSize;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) throw new Error('Canvas 2D de salida no disponible.');

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.clearRect(0, 0, outSize, outSize);
  outCtx.drawImage(srcCanvas, minX, minY, cropW, cropH, dx, dy, drawW, drawH);

  let quality = 0.88;
  let dataUrl = outCanvas.toDataURL('image/webp', quality);
  if (!dataUrl.startsWith('data:image/webp')) {
    return outCanvas.toDataURL('image/png');
  }

  while (dataUrl.length > 260000 && quality > 0.5) {
    quality = Math.max(0.5, quality - 0.08);
    dataUrl = outCanvas.toDataURL('image/webp', quality);
  }

  return dataUrl;
}

/**
 * Automatically isolates the central drink silhouette on a transparent WebP cutout:
 * - Already transparent images: trims empty space tightly without touching alpha detail.
 * - Opaque photos: runs edge-aware multi-seed border floodfill + Sobel boundary guard
 *   + anti-aliased edge defringing so only the drink floats on the dark studio stage.
 */
export async function ensureHeroCutoutImage(rawSrc: string): Promise<string> {
  const src = rawSrc.trim();
  if (!src) return '/assets/aistudio/alaska-iced-latte-cutout.webp';

  const known = resolveHeroCutoutImage(src);
  if (isKnownPreCutout(known)) {
    return known;
  }

  const cached = cutoutMemoryCache.get(known);
  if (cached) return cached;

  try {
    const img = await loadImageForCutout(known);
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) return known;

    const maxDim = 560;
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const width = Math.max(32, Math.round(natW * scale));
    const height = Math.max(32, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return known;

    ctx.drawImage(img, 0, 0, width, height);

    let pixels: Uint8ClampedArray;
    try {
      pixels = ctx.getImageData(0, 0, width, height).data;
    } catch {
      // Cross-origin image blocks pixel reads; caller still renders borderless without card frame
      return known;
    }

    const total = width * height;
    const existingAlpha = new Uint8ClampedArray(total);

    // Check if image already has substantial transparent perimeter
    let borderChecked = 0;
    let borderTransparent = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        const a = pixels[idx * 4 + 3];
        existingAlpha[idx] = a;
        if (x < 4 || x >= width - 4 || y < 4 || y >= height - 4) {
          borderChecked++;
          if (a < 180) borderTransparent++;
        }
      }
    }

    if (borderChecked > 0 && borderTransparent / borderChecked > 0.35) {
      // Already a transparent cutout; just normalize framing if needed
      if (known.startsWith('data:image/webp') && known.length < 280000) {
        cutoutMemoryCache.set(known, known);
        return known;
      }
      const trimmed = encodeSquareCutout(canvas, existingAlpha, pixels, width, height);
      cutoutMemoryCache.set(known, trimmed);
      return trimmed;
    }

    // Build luma + Sobel gradient magnitude to block floodfill from crossing cup/straw edges
    const luma = new Float32Array(total);
    for (let i = 0; i < total; i++) {
      luma[i] =
        0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2];
    }

    const grad = new Float32Array(total);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const gx =
          -luma[idx - width - 1] -
          2 * luma[idx - 1] -
          luma[idx + width - 1] +
          luma[idx - width + 1] +
          2 * luma[idx + 1] +
          luma[idx + width + 1];
        const gy =
          -luma[idx - width - 1] -
          2 * luma[idx - width] -
          luma[idx - width + 1] +
          luma[idx + width - 1] +
          2 * luma[idx + width] +
          luma[idx + width + 1];
        grad[idx] = Math.hypot(gx, gy) * 0.25;
      }
    }

    // Sample corner & top/side background colors to establish global background reference
    const sampleCoords: Array<[number, number]> = [
      [2, 2],
      [width - 3, 2],
      [2, Math.floor(height * 0.25)],
      [width - 3, Math.floor(height * 0.25)],
      [2, Math.floor(height * 0.55)],
      [width - 3, Math.floor(height * 0.55)],
      [2, height - 4],
      [width - 3, height - 4],
      [Math.floor(width * 0.2), 2],
      [Math.floor(width * 0.8), 2],
    ];

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    for (const [sx, sy] of sampleCoords) {
      const p = (sy * width + sx) * 4;
      sumR += pixels[p];
      sumG += pixels[p + 1];
      sumB += pixels[p + 2];
    }
    const bgR = sumR / sampleCoords.length;
    const bgG = sumG / sampleCoords.length;
    const bgB = sumB / sampleCoords.length;

    const colorDist = (idxA: number, rB: number, gB: number, bB: number): number => {
      const p = idxA * 4;
      const dr = pixels[p] - rB;
      const dg = pixels[p + 1] - gB;
      const db = pixels[p + 2] - bB;
      return Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db);
    };

    const colorDistPair = (idxA: number, idxB: number): number => {
      const pA = idxA * 4;
      const pB = idxB * 4;
      const dr = pixels[pA] - pixels[pB];
      const dg = pixels[pA + 1] - pixels[pB + 1];
      const db = pixels[pA + 2] - pixels[pB + 2];
      return Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db);
    };

    // Multi-seed edge-aware BFS floodfill from perimeter
    const isBg = new Uint8Array(total);
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let qHead = 0;
    let qTail = 0;

    const trySeed = (x: number, y: number) => {
      const idx = y * width + x;
      if (visited[idx]) return;
      if (colorDist(idx, bgR, bgG, bgB) < 62 || grad[idx] < 16) {
        visited[idx] = 1;
        isBg[idx] = 1;
        queue[qTail++] = idx;
      }
    };

    for (let x = 0; x < width; x++) {
      trySeed(x, 0);
      trySeed(x, 1);
      if (x < width * 0.25 || x > width * 0.75) {
        trySeed(x, height - 1);
      }
    }
    for (let y = 0; y < height; y++) {
      trySeed(0, y);
      trySeed(1, y);
      trySeed(width - 1, y);
      trySeed(width - 2, y);
    }

    const dirs = [-1, 1, -width, width];
    while (qHead < qTail) {
      const curr = queue[qHead++];
      const cx = curr % width;
      const cy = (curr - cx) / width;

      for (let d = 0; d < 4; d++) {
        if (d === 0 && cx === 0) continue;
        if (d === 1 && cx === width - 1) continue;
        if (d === 2 && cy === 0) continue;
        if (d === 3 && cy === height - 1) continue;

        const next = curr + dirs[d];
        if (visited[next]) continue;

        const stepDiff = colorDistPair(curr, next);
        const globalDiff = colorDist(next, bgR, bgG, bgB);
        const edgeStrength = grad[next];

        // Allow smooth background gradients while stopping cleanly at sharp cup borders
        const allowedGlobal = edgeStrength > 24 ? 26 : 56;
        const allowedStep = edgeStrength > 24 ? 12 : 24;

        if (globalDiff < allowedGlobal && stepDiff < allowedStep) {
          visited[next] = 1;
          isBg[next] = 1;
          queue[qTail++] = next;
        }
      }
    }

    // Compute smooth alpha channel with 1px edge erosion & soft feathering to avoid white fringes on dark bg
    const alphaOut = new Uint8ClampedArray(total);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (isBg[idx]) {
          alphaOut[idx] = 0;
          continue;
        }
        // Count background neighbors in 3x3 window
        let bgNeighbors = 0;
        for (let oy = -1; oy <= 1; oy++) {
          const ny = y + oy;
          if (ny < 0 || ny >= height) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = x + ox;
            if (nx < 0 || nx >= width) continue;
            if (isBg[ny * width + nx]) bgNeighbors++;
          }
        }
        if (bgNeighbors >= 5) {
          alphaOut[idx] = 0;
        } else if (bgNeighbors >= 3) {
          alphaOut[idx] = 96;
        } else if (bgNeighbors >= 1) {
          alphaOut[idx] = 198;
        } else {
          alphaOut[idx] = 255;
        }
      }
    }

    // Verify we kept a meaningful central subject (> 8% of canvas); otherwise leave as-is
    let fgCount = 0;
    for (let i = 0; i < total; i++) {
      if (alphaOut[i] > 128) fgCount++;
    }
    if (fgCount < total * 0.08) {
      return known;
    }

    const cutoutDataUrl = encodeSquareCutout(canvas, alphaOut, pixels, width, height);
    cutoutMemoryCache.set(known, cutoutDataUrl);
    return cutoutDataUrl;
  } catch {
    return known;
  }
}
