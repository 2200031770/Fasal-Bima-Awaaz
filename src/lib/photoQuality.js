/**
 * Photo quality check, runs fully on the phone (no network, no AI service).
 * Looks at two things: how sharp the picture is (variance of the Laplacian, the standard blur test)
 * and how bright it is. It cannot know WHAT is in the photo; the farmer still confirms that.
 * Thresholds are starting values: tune them with real photos from a real phone.
 */
export const THRESHOLDS = { blurBelow: 35, darkBelow: 45, brightAbove: 225, maxSide: 320 };

/** gray: Uint8ClampedArray/Array of w*h luma values (0-255). Returns { sharpness, brightness, verdict }. */
export function scoreGray(gray, w, h, t = THRESHOLDS) {
  if (!gray || w < 3 || h < 3) return { sharpness: 0, brightness: 0, verdict: 'unknown' };
  let sum = 0;
  for (let i = 0; i < w * h; i += 1) sum += gray[i];
  const brightness = sum / (w * h);

  // Laplacian: 4*centre - up - down - left - right. Sharp edges give large values, blur gives ~0.
  let n = 0;
  let lSum = 0;
  let lSq = 0;
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = y * w + x;
      const v = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
      lSum += v;
      lSq += v * v;
      n += 1;
    }
  }
  const mean = lSum / n;
  const sharpness = lSq / n - mean * mean;

  let verdict = 'ok';
  if (brightness < t.darkBelow) verdict = 'dark';
  else if (brightness > t.brightAbove) verdict = 'bright';
  else if (sharpness < t.blurBelow) verdict = 'blurry';
  return { sharpness, brightness, verdict };
}

/** Load a File into a small canvas and score it. Always resolves; 'unknown' when the browser cannot decode it. */
export async function checkPhotoFile(file, t = THRESHOLDS) {
  try {
    if (typeof document === 'undefined') return { verdict: 'unknown' };
    let bmp;
    if (typeof createImageBitmap === 'function') bmp = await createImageBitmap(file);
    else return { verdict: 'unknown' };
    const scale = Math.min(1, t.maxSide / Math.max(bmp.width, bmp.height));
    const w = Math.max(3, Math.round(bmp.width * scale));
    const h = Math.max(3, Math.round(bmp.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { verdict: 'unknown' };
    ctx.drawImage(bmp, 0, 0, w, h);
    if (typeof bmp.close === 'function') bmp.close();
    const { data } = ctx.getImageData(0, 0, w, h);
    const gray = new Uint8ClampedArray(w * h);
    for (let i = 0, j = 0; i < data.length; i += 4, j += 1) {
      gray[j] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }
    return scoreGray(gray, w, h, t);
  } catch {
    return { verdict: 'unknown' };
  }
}
