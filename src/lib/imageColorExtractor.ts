/**
 * Real Client-Side Visual Signal Extractor
 * Runs entirely in browser memory on a tiny sampled canvas (<10ms).
 * Computes dominant color palette, closest standard aspect ratio, lighting key,
 * contrast level, and color temperature hint with zero API calls or uploads.
 */

export interface ColorSwatch {
  hex: string;
  rgb: [number, number, number];
  share: number; // 0..100 percentage of sampled pixels
}

export interface ImageSignalReport {
  palette: ColorSwatch[];
  aspectRatioLabel: string;
  orientation: 'Landscape' | 'Portrait' | 'Square';
  lightingKey: 'High-Key' | 'Balanced' | 'Low-Key';
  temperature: 'Warm' | 'Neutral' | 'Cool';
  contrast: 'High Contrast' | 'Balanced' | 'Soft';
  meanLuminance: number; // 0..255
}

const STANDARD_RATIOS: { label: string; value: number }[] = [
  { label: '1:1', value: 1 },
  { label: '5:4', value: 5 / 4 },
  { label: '4:5', value: 4 / 5 },
  { label: '4:3', value: 4 / 3 },
  { label: '3:4', value: 3 / 4 },
  { label: '3:2', value: 3 / 2 },
  { label: '2:3', value: 2 / 3 },
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
  { label: '21:9', value: 21 / 9 },
];

export function detectClosestAspectRatio(width: number, height: number): {
  label: string;
  orientation: 'Landscape' | 'Portrait' | 'Square';
} {
  if (!width || !height) {
    return { label: '16:9', orientation: 'Landscape' };
  }
  const actual = width / height;
  let best = STANDARD_RATIOS[0];
  let bestDiff = Infinity;

  for (const r of STANDARD_RATIOS) {
    const diff = Math.abs(Math.log(actual / r.value));
    if (diff < bestDiff) {
      bestDiff = diff;
      best = r;
    }
  }

  let orientation: 'Landscape' | 'Portrait' | 'Square' = 'Square';
  if (actual > 1.08) orientation = 'Landscape';
  else if (actual < 0.92) orientation = 'Portrait';

  return { label: best.label, orientation };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function colorDistance(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114);
}

export function extractImageSignals(dataUrl: string): Promise<ImageSignalReport> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const { label: aspectRatioLabel, orientation } = detectClosestAspectRatio(w, h);

        const sampleMax = 96;
        const scale = Math.min(1, sampleMax / Math.max(w, h));
        const sw = Math.max(1, Math.round(w * scale));
        const sh = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          throw new Error('Canvas unavailable');
        }
        ctx.drawImage(img, 0, 0, sw, sh);
        const { data } = ctx.getImageData(0, 0, sw, sh);

        // Quantize RGB into buckets of 24 for fast perceptual clustering
        const buckets = new Map<string, { count: number; rSum: number; gSum: number; bSum: number }>();
        let lumSum = 0;
        let lumSqSum = 0;
        let warmthSum = 0;
        let totalPixels = 0;

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue; // ignore transparent pixels
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          lumSum += lum;
          lumSqSum += lum * lum;
          warmthSum += (r - b);
          totalPixels++;

          const qr = Math.floor(r / 24) * 24 + 12;
          const qg = Math.floor(g / 24) * 24 + 12;
          const qb = Math.floor(b / 24) * 24 + 12;
          const key = `${qr},${qg},${qb}`;
          const existing = buckets.get(key);
          if (existing) {
            existing.count++;
            existing.rSum += r;
            existing.gSum += g;
            existing.bSum += b;
          } else {
            buckets.set(key, { count: 1, rSum: r, gSum: g, bSum: b });
          }
        }

        if (totalPixels === 0) {
          resolve({
            palette: [],
            aspectRatioLabel,
            orientation,
            lightingKey: 'Balanced',
            temperature: 'Neutral',
            contrast: 'Balanced',
            meanLuminance: 128,
          });
          return;
        }

        const meanLum = lumSum / totalPixels;
        const variance = Math.max(0, lumSqSum / totalPixels - meanLum * meanLum);
        const stdDev = Math.sqrt(variance);
        const avgWarmth = warmthSum / totalPixels;

        // Sort buckets by population and pick 5 visually distinct centroids
        const sortedBuckets = Array.from(buckets.values())
          .sort((a, b) => b.count - a.count)
          .map((bk) => ({
            rgb: [bk.rSum / bk.count, bk.gSum / bk.count, bk.bSum / bk.count] as [number, number, number],
            count: bk.count,
          }));

        const chosen: { rgb: [number, number, number]; count: number }[] = [];
        for (const candidate of sortedBuckets) {
          if (chosen.length >= 5) break;
          const tooClose = chosen.some((c) => colorDistance(c.rgb, candidate.rgb) < 28);
          if (!tooClose) {
            chosen.push(candidate);
          }
        }

        // Fill remaining slots if image is nearly monochromatic
        if (chosen.length < 5) {
          for (const candidate of sortedBuckets) {
            if (chosen.length >= 5) break;
            if (!chosen.includes(candidate)) {
              chosen.push(candidate);
            }
          }
        }

        const chosenTotal = chosen.reduce((acc, c) => acc + c.count, 0) || 1;
        const palette: ColorSwatch[] = chosen.map((c) => ({
          hex: rgbToHex(c.rgb[0], c.rgb[1], c.rgb[2]),
          rgb: [Math.round(c.rgb[0]), Math.round(c.rgb[1]), Math.round(c.rgb[2])],
          share: Math.max(1, Math.round((c.count / chosenTotal) * 100)),
        }));

        const lightingKey: ImageSignalReport['lightingKey'] =
          meanLum >= 165 ? 'High-Key' : meanLum <= 88 ? 'Low-Key' : 'Balanced';
        const temperature: ImageSignalReport['temperature'] =
          avgWarmth >= 14 ? 'Warm' : avgWarmth <= -12 ? 'Cool' : 'Neutral';
        const contrast: ImageSignalReport['contrast'] =
          stdDev >= 64 ? 'High Contrast' : stdDev <= 38 ? 'Soft' : 'Balanced';

        resolve({
          palette,
          aspectRatioLabel,
          orientation,
          lightingKey,
          temperature,
          contrast,
          meanLuminance: Math.round(meanLum),
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Could not read image pixels.'));
    img.src = dataUrl;
  });
}
