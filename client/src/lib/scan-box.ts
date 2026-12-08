/**
 * Small, deliberately conservative image heuristic used while framing a test
 * cassette.  This is not a test-result reader (and must not be used as one).
 *
 * The implementation works on a very small luminance image and does not use
 * Canvas or any other browser/image dependency.  That is useful here because
 * this function is called for every camera frame.
 */

export interface ScanImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface ScanBoxBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ScanBoxResult {
  found: boolean;
  signature: Float32Array;
  reason: string;
  bounds?: ScanBoxBounds;
}

const THUMBNAIL_WIDTH = 16;
const THUMBNAIL_HEIGHT = 12;
const MAX_WORKING_DIMENSION = 128;

function clamp(value: number, low = 0, high = 1): number {
  return Math.max(low, Math.min(high, value));
}

function luminance(r: number, g: number, b: number): number {
  return r * 0.299 + g * 0.587 + b * 0.114;
}

function imageIsUsable(image: ScanImage): boolean {
  return (
    Number.isInteger(image.width) &&
    Number.isInteger(image.height) &&
    image.width >= 2 &&
    image.height >= 2 &&
    image.width <= 100_000 &&
    image.height <= 100_000 &&
    image.data.length >= image.width * image.height * 4
  );
}

/**
 * Make a normalized luminance thumbnail.  The mean and standard deviation
 * normalization makes the signature insensitive to a modest exposure change,
 * which is important when comparing successive camera frames.
 */
function makeSignature(image: ScanImage): Float32Array {
  const signature = new Float32Array(THUMBNAIL_WIDTH * THUMBNAIL_HEIGHT);
  if (!imageIsUsable(image)) {
    return signature;
  }

  let total = 0;
  let totalSquared = 0;
  for (let ty = 0; ty < THUMBNAIL_HEIGHT; ty += 1) {
    const y = Math.min(
      image.height - 1,
      Math.floor(((ty + 0.5) * image.height) / THUMBNAIL_HEIGHT),
    );
    for (let tx = 0; tx < THUMBNAIL_WIDTH; tx += 1) {
      const x = Math.min(
        image.width - 1,
        Math.floor(((tx + 0.5) * image.width) / THUMBNAIL_WIDTH),
      );
      const offset = (y * image.width + x) * 4;
      const value = luminance(
        image.data[offset],
        image.data[offset + 1],
        image.data[offset + 2],
      );
      const index = ty * THUMBNAIL_WIDTH + tx;
      signature[index] = value;
      total += value;
      totalSquared += value * value;
    }
  }

  const count = signature.length;
  const mean = total / count;
  const variance = Math.max(0, totalSquared / count - mean * mean);
  const standardDeviation = Math.sqrt(variance);
  // Three standard deviations cover most ordinary camera thumbnails while
  // leaving enough contrast for a small printed line in the cassette.
  const scale = Math.max(standardDeviation * 3, 24);
  for (let i = 0; i < signature.length; i += 1) {
    signature[i] = clamp(0.5 + (signature[i] - mean) / scale);
  }
  return signature;
}

function makeWorkingLuminance(image: ScanImage): {
  values: Float32Array;
  width: number;
  height: number;
} {
  const scale = Math.min(1, MAX_WORKING_DIMENSION / Math.max(image.width, image.height));
  const width = Math.max(2, Math.round(image.width * scale));
  const height = Math.max(2, Math.round(image.height * scale));
  const values = new Float32Array(width * height);

  for (let y = 0; y < height; y += 1) {
    // Area averaging is intentionally avoided: nearest samples retain thin
    // cassette markings and make this path cheap enough for live video.
    const sourceY = Math.min(image.height - 1, Math.floor((y + 0.5) * image.height / height));
    for (let x = 0; x < width; x += 1) {
      const sourceX = Math.min(image.width - 1, Math.floor((x + 0.5) * image.width / width));
      const offset = (sourceY * image.width + sourceX) * 4;
      values[y * width + x] = luminance(
        image.data[offset],
        image.data[offset + 1],
        image.data[offset + 2],
      );
    }
  }
  return { values, width, height };
}

function rectangleMean(
  values: Float32Array,
  width: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): number {
  const left = Math.max(0, Math.min(width - 1, Math.floor(x0)));
  const right = Math.max(left + 1, Math.min(width, Math.ceil(x1)));
  const height = values.length / width;
  const top = Math.max(0, Math.min(height - 1, Math.floor(y0)));
  const bottom = Math.max(top + 1, Math.min(height, Math.ceil(y1)));
  let sum = 0;
  let count = 0;
  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      sum += values[y * width + x];
      count += 1;
    }
  }
  return count ? sum / count : 0;
}

function rectangleStandardDeviation(
  values: Float32Array,
  width: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  mean: number,
): number {
  const left = Math.max(0, Math.min(width - 1, Math.floor(x0)));
  const right = Math.max(left + 1, Math.min(width, Math.ceil(x1)));
  const height = values.length / width;
  const top = Math.max(0, Math.min(height - 1, Math.floor(y0)));
  const bottom = Math.max(top + 1, Math.min(height, Math.ceil(y1)));
  let squared = 0;
  let count = 0;
  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const difference = values[y * width + x] - mean;
      squared += difference * difference;
      count += 1;
    }
  }
  return count ? Math.sqrt(squared / count) : 0;
}

function segmentDifference(
  values: Float32Array,
  width: number,
  side: "top" | "bottom" | "left" | "right",
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  segment: number,
  segmentCount: number,
): number {
  const boxWidth = x1 - x0;
  const boxHeight = y1 - y0;
  const insetX = Math.max(1, boxWidth * 0.12);
  const insetY = Math.max(1, boxHeight * 0.12);
  const band = Math.max(1.5, Math.min(boxWidth, boxHeight) * 0.055);
  let inside: number;
  let outside: number;

  if (side === "top" || side === "bottom") {
    const segmentStart = x0 + insetX + ((boxWidth - insetX * 2) * segment) / segmentCount;
    const segmentEnd = x0 + insetX + ((boxWidth - insetX * 2) * (segment + 1)) / segmentCount;
    if (side === "top") {
      inside = rectangleMean(values, width, segmentStart, y0 + band, segmentEnd, y0 + band * 3);
      outside = rectangleMean(values, width, segmentStart, y0 - band * 3, segmentEnd, y0 - band);
    } else {
      inside = rectangleMean(values, width, segmentStart, y1 - band * 3, segmentEnd, y1 - band);
      outside = rectangleMean(values, width, segmentStart, y1 + band, segmentEnd, y1 + band * 3);
    }
  } else {
    const segmentStart = y0 + insetY + ((boxHeight - insetY * 2) * segment) / segmentCount;
    const segmentEnd = y0 + insetY + ((boxHeight - insetY * 2) * (segment + 1)) / segmentCount;
    if (side === "left") {
      inside = rectangleMean(values, width, x0 + band, segmentStart, x0 + band * 3, segmentEnd);
      outside = rectangleMean(values, width, x0 - band * 3, segmentStart, x0 - band, segmentEnd);
    } else {
      inside = rectangleMean(values, width, x1 - band * 3, segmentStart, x1 - band, segmentEnd);
      outside = rectangleMean(values, width, x1 + band, segmentStart, x1 + band * 3, segmentEnd);
    }
  }
  return Math.abs(inside - outside);
}

interface Candidate {
  score: number;
  detail: number;
  minimumSide: number;
  sideMean: number;
  coverage: number;
  bounds: ScanBoxBounds;
}

function inspectCandidate(
  values: Float32Array,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): Candidate | null {
  const boxWidth = x1 - x0;
  const boxHeight = y1 - y0;
  // Multiplex cassettes are commonly portrait-oriented (about 0.78 wide
  // per unit of height), while lateral-flow cassettes are usually landscape.
  // Keep both families, including nearly square boxes, in the same bounded
  // candidate search.
  if (boxWidth < 18 || boxHeight < 8 || boxWidth / boxHeight < 0.4 || boxWidth / boxHeight > 5.5) {
    return null;
  }

  const bodyMean = rectangleMean(
    values,
    width,
    x0 + boxWidth * 0.13,
    y0 + boxHeight * 0.16,
    x1 - boxWidth * 0.13,
    y1 - boxHeight * 0.16,
  );
  // An actual cassette is light enough to be visible.  This also quickly
  // rejects a dark shirt, desk, or pocket filling the camera view.
  if (bodyMean < 108) {
    return null;
  }

  const detailX0 = x0 + boxWidth * 0.2;
  const detailX1 = x1 - boxWidth * 0.2;
  const detailY0 = y0 + boxHeight * 0.24;
  const detailY1 = y1 - boxHeight * 0.24;
  const detailMean = rectangleMean(values, width, detailX0, detailY0, detailX1, detailY1);
  const detailDeviation = rectangleStandardDeviation(
    values,
    width,
    detailX0,
    detailY0,
    detailX1,
    detailY1,
    detailMean,
  );
  const detailWidth = Math.max(1, Math.ceil(detailX1 - detailX0));
  const detailHeight = Math.max(1, Math.ceil(detailY1 - detailY0));
  let darkPixels = 0;
  let localDifference = 0;
  let localCount = 0;
  for (let y = Math.max(0, Math.floor(detailY0)); y < Math.min(height, Math.ceil(detailY1)); y += 1) {
    for (let x = Math.max(0, Math.floor(detailX0)); x < Math.min(width, Math.ceil(detailX1)); x += 1) {
      const current = values[y * width + x];
      if (current < detailMean - 14) {
        darkPixels += 1;
      }
      if (x + 1 < width && x + 1 < detailX1) {
        localDifference += Math.abs(current - values[y * width + x + 1]);
        localCount += 1;
      }
      if (y + 1 < height && y + 1 < detailY1) {
        localDifference += Math.abs(current - values[(y + 1) * width + x]);
        localCount += 1;
      }
    }
  }
  const darkFraction = darkPixels / Math.max(1, detailWidth * detailHeight);
  const averageLocalDifference = localDifference / Math.max(1, localCount);
  // Use several weak indicators rather than requiring a particular printed
  // layout: different cassette models put windows and lettering in different
  // places.
  const detail = Math.max(
    clamp((detailDeviation - 2) / 26),
    clamp(darkFraction * 4),
    clamp((averageLocalDifference - 1) / 16),
  );
  if (detail < 0.075) {
    return null;
  }

  const sides: Array<"top" | "bottom" | "left" | "right"> = [
    "top",
    "bottom",
    "left",
    "right",
  ];
  const segmentCount = 7;
  const sideMeans: number[] = [];
  const sideCoverages: number[] = [];
  for (const side of sides) {
    const differences: number[] = [];
    for (let segment = 0; segment < segmentCount; segment += 1) {
      differences.push(
        segmentDifference(values, width, side, x0, y0, x1, y1, segment, segmentCount),
      );
    }
    sideMeans.push(differences.reduce((sum, value) => sum + value, 0) / segmentCount);
    sideCoverages.push(
      differences.filter((difference) => difference >= 7).length / segmentCount,
    );
  }

  const minimumSide = Math.min(...sideMeans);
  const sideMean = sideMeans.reduce((sum, value) => sum + value, 0) / sideMeans.length;
  const coverage = Math.min(...sideCoverages);
  if (minimumSide < 5 || sideMean < 10 || coverage < 3 / 7) {
    return null;
  }

  const edgeScore = clamp((sideMean - 7) / 45) * 0.65 + coverage * 0.35;
  const brightnessScore = clamp((bodyMean - 108) / 115);
  const separation = rectangleMean(
    values,
    width,
    Math.max(0, x0 - boxWidth * 0.08),
    Math.max(0, y0 - boxHeight * 0.08),
    Math.min(width, x1 + boxWidth * 0.08),
    Math.min(height, y1 + boxHeight * 0.08),
  );
  const score =
    edgeScore * 0.57 +
    detail * 0.25 +
    brightnessScore * 0.1 +
    clamp((bodyMean - separation + 45) / 90) * 0.08;
  return {
    score,
    detail,
    minimumSide,
    sideMean,
    coverage,
    bounds: {
      x: x0 / width,
      y: y0 / height,
      width: boxWidth / width,
      height: boxHeight / height,
    },
  };
}

/**
 * Find a centered, light, cassette-like rectangle with some interior detail.
 * A positive result only means that the camera is plausibly framed; it says
 * nothing about the identity of a device or the result printed on it.
 */
export function detectScanBox(image: ScanImage): ScanBoxResult {
  const signature = makeSignature(image);
  if (!imageIsUsable(image)) {
    return { found: false, signature, reason: "invalid image data" };
  }

  const working = makeWorkingLuminance(image);
  let sum = 0;
  let sumSquared = 0;
  for (let i = 0; i < working.values.length; i += 1) {
    const value = working.values[i];
    sum += value;
    sumSquared += value * value;
  }
  const count = working.values.length;
  const mean = sum / count;
  const standardDeviation = Math.sqrt(Math.max(0, sumSquared / count - mean * mean));
  if (mean < 48) {
    return { found: false, signature, reason: "scene is too dark" };
  }
  if (standardDeviation < 4) {
    return { found: false, signature, reason: "no visible rectangular detail" };
  }

  let best: Candidate | null = null;
  const widths = [0.46, 0.56, 0.66, 0.76, 0.86, 0.92];
  // The first six cover the usual landscape cassette sizes.  The final
  // three keep square and portrait candidates available without an unbounded
  // scan (6 x 9 sizes x 9 center positions).
  const heights = [0.24, 0.32, 0.4, 0.5, 0.6, 0.7, 0.76, 0.86, 0.92];
  const centers = [0.4, 0.5, 0.6];
  for (const widthFraction of widths) {
    for (const heightFraction of heights) {
      for (const centerX of centers) {
        for (const centerY of centers) {
          const x0 = (centerX - widthFraction / 2) * working.width;
          const x1 = (centerX + widthFraction / 2) * working.width;
          const y0 = (centerY - heightFraction / 2) * working.height;
          const y1 = (centerY + heightFraction / 2) * working.height;
          if (x0 < 2 || y0 < 2 || x1 > working.width - 2 || y1 > working.height - 2) {
            continue;
          }
          const candidate = inspectCandidate(
            working.values,
            working.width,
            working.height,
            x0,
            y0,
            x1,
            y1,
          );
          if (candidate && (!best || candidate.score > best.score)) {
            best = candidate;
          }
        }
      }
    }
  }

  if (!best) {
    return { found: false, signature, reason: "no centered rectangular boundary with interior detail" };
  }
  if (best.score < 0.34) {
    return { found: false, signature, reason: "rectangle is not a clear light cassette" };
  }
  return {
    found: true,
    signature,
    reason: "centered light rectangle with interior detail",
    bounds: best.bounds,
  };
}

/**
 * Compare two detector signatures.  The per-frame normalization makes this
 * tolerant of auto-exposure changes, while the thumbnail shape still changes
 * noticeably when the cassette moves.
 */
export function framesAreStable(a: Float32Array, b: Float32Array): boolean {
  if (a.length === 0 || a.length !== b.length) {
    return false;
  }

  let meanA = 0;
  let meanB = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (!Number.isFinite(a[i]) || !Number.isFinite(b[i])) {
      return false;
    }
    meanA += a[i];
    meanB += b[i];
  }
  meanA /= a.length;
  meanB /= b.length;

  let varianceA = 0;
  let varianceB = 0;
  for (let i = 0; i < a.length; i += 1) {
    varianceA += (a[i] - meanA) ** 2;
    varianceB += (b[i] - meanB) ** 2;
  }
  const standardDeviationA = Math.sqrt(varianceA / a.length);
  const standardDeviationB = Math.sqrt(varianceB / b.length);
  if (standardDeviationA < 0.0001 && standardDeviationB < 0.0001) {
    return true;
  }

  const scaleA = Math.max(standardDeviationA, 0.02);
  const scaleB = Math.max(standardDeviationB, 0.02);
  let motion = 0;
  for (let i = 0; i < a.length; i += 1) {
    const normalizedA = (a[i] - meanA) / scaleA;
    const normalizedB = (b[i] - meanB) / scaleB;
    motion += Math.abs(normalizedA - normalizedB);
  }
  motion /= a.length;
  return motion <= 0.18;
}