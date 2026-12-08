import { detectScanBox, type ScanBoxBounds } from "./scan-box";
import type { ScanBandEvidence } from "@shared/scan-evidence";

export interface PreparedScanImage {
  dataUrl: string;
  bandEvidence: ScanBandEvidence;
}

export interface ImageCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

function isRedOrMagentaBandPixel(r: number, g: number, b: number): boolean {
  return r > 90 && r - g > 35 && r - b > 18 && r > g * 1.25;
}

/** Find narrow colored horizontal strokes; this only provides locations to inspect. */
export function detectColoredStrokeCandidates(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): ScanBandEvidence {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      data.length < width * height * 4) {
    return { width: 0, height: 0, candidates: [] };
  }

  const rowCounts = new Uint32Array(height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      if (isRedOrMagentaBandPixel(data[offset], data[offset + 1], data[offset + 2])) {
        rowCounts[y] += 1;
      }
    }
  }

  const rowThreshold = Math.max(4, Math.ceil(width * 0.004));
  const candidates: ScanBandEvidence["candidates"] = [];
  let rowStart = -1;
  let lastActiveRow = -1;

  const addRowGroup = (y0: number, y1: number) => {
    const groupHeight = y1 - y0 + 1;
    if (groupHeight < 2 || groupHeight > Math.max(36, Math.ceil(height * 0.08))) return;
    const candidateStart = candidates.length;
    const xCounts = new Uint16Array(width);
    let pixelCount = 0;
    for (let y = y0; y <= y1; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const offset = (y * width + x) * 4;
        if (isRedOrMagentaBandPixel(data[offset], data[offset + 1], data[offset + 2])) {
          xCounts[x] += 1;
          pixelCount += 1;
        }
      }
    }

    const columnThreshold = Math.max(2, Math.ceil(groupHeight * 0.08));
    const minStrokeWidth = Math.max(7, Math.ceil(width * 0.009));
    let xStart = -1;
    let lastActiveColumn = -1;
    const addColumnRun = (x0: number, x1: number) => {
      if (x1 - x0 + 1 < minStrokeWidth) return;
      candidates.push({
        x0: x0 / width,
        x1: (x1 + 1) / width,
        y0: y0 / height,
        y1: (y1 + 1) / height,
      });
    };

    for (let x = 0; x < width; x += 1) {
      if (xCounts[x] >= columnThreshold) {
        if (xStart < 0) xStart = x;
        lastActiveColumn = x;
      } else if (xStart >= 0 && x - lastActiveColumn > 2) {
        addColumnRun(xStart, lastActiveColumn);
        xStart = -1;
      }
    }
    if (xStart >= 0) addColumnRun(xStart, lastActiveColumn);

    // Filter sparse text/noise fragments, while leaving the positions
    // advisory so an image reader still decides whether a stroke is a band.
    if (pixelCount < minStrokeWidth * 3) {
      candidates.length = candidateStart;
    }
  };

  const flushRows = () => {
    if (rowStart >= 0) addRowGroup(rowStart, lastActiveRow);
    rowStart = -1;
    lastActiveRow = -1;
  };

  for (let y = 0; y < height; y += 1) {
    if (rowCounts[y] >= rowThreshold) {
      if (rowStart >= 0 && y - lastActiveRow > 3) flushRows();
      if (rowStart < 0) rowStart = y;
      lastActiveRow = y;
    } else if (rowStart >= 0 && y - lastActiveRow > 2) {
      flushRows();
    }
  }
  flushRows();

  const orderedCandidates = candidates.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  return {
    width,
    height,
    // Never truncate evidence: an unusually noisy crop should simply skip
    // pixel corroboration rather than present an incomplete candidate list.
    candidates: orderedCandidates.length <= 24 ? orderedCandidates : [],
  };
}

/** Expand the detector's box to include the whole cassette, not just its windows. */
export function cassetteCropForImage(bounds: ScanBoxBounds, width: number, height: number): ImageCrop {
  const detectedAspect = (bounds.width * width) / (bounds.height * height);
  const shortSide = Math.min(width, height);
  let cropWidth: number;
  let cropHeight: number;

  if (detectedAspect > 1.35) {
    cropWidth = Math.min(width, shortSide * 0.92);
    cropHeight = Math.min(height, cropWidth / 1.6);
  } else if (height > width * 1.25) {
    cropWidth = width * 0.88;
    cropHeight = Math.min(height, cropWidth / 0.76);
  } else {
    cropWidth = Math.min(width, shortSide * 0.65);
    cropHeight = Math.min(height, shortSide * 0.78);
  }

  const centerX = (bounds.x + bounds.width / 2) * width;
  const centerY = height * 0.53;
  const x = Math.max(0, Math.min(width - cropWidth, centerX - cropWidth / 2));
  const y = Math.max(0, Math.min(height - cropHeight, centerY - cropHeight / 2));
  return { x, y, width: cropWidth, height: cropHeight };
}

/** Bound canvas allocations on mobile; encode asynchronously instead of toDataURL. */
export async function encodeScanImage(source: CanvasImageSource, width: number, height: number): Promise<PreparedScanImage> {
  if (!width || !height) throw new Error("The camera frame is not ready yet.");
  const detectionCanvas = document.createElement("canvas");
  const detectionScale = Math.min(1, 320 / Math.max(width, height));
  detectionCanvas.width = Math.max(1, Math.round(width * detectionScale));
  detectionCanvas.height = Math.max(1, Math.round(height * detectionScale));
  const canvas = document.createElement("canvas");
  try {
    const detectionContext = detectionCanvas.getContext("2d", { willReadFrequently: true });
    let crop = { x: 0, y: 0, width, height };
    if (detectionContext) {
      detectionContext.drawImage(source, 0, 0, detectionCanvas.width, detectionCanvas.height);
      const detection = detectScanBox({
        data: detectionContext.getImageData(0, 0, detectionCanvas.width, detectionCanvas.height).data,
        width: detectionCanvas.width,
        height: detectionCanvas.height,
      });
      if (detection.found && detection.bounds) {
        crop = cassetteCropForImage(detection.bounds, width, height);
      }
    }

    // Cropping gives the vision reader more of the available image detail for
    // small bands and abbreviations. If no cassette-like box is found, retain
    // the original full frame rather than rejecting it.
    const scale = Math.min(1, 2048 / Math.max(crop.width, crop.height));
    canvas.width = Math.max(1, Math.round(crop.width * scale));
    canvas.height = Math.max(1, Math.round(crop.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser could not prepare the image.");
    ctx.drawImage(
      source,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const bandEvidence = detectColoredStrokeCandidates(
      ctx.getImageData(0, 0, canvas.width, canvas.height).data,
      canvas.width,
      canvas.height,
    );
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Image capture failed. Please try again.")), "image/jpeg", 0.94);
    });
    return await new Promise<PreparedScanImage>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("The image could not be read."));
      reader.onload = () => typeof reader.result === "string"
        ? resolve({ dataUrl: reader.result, bandEvidence })
        : reject(new Error("The image could not be read."));
      reader.readAsDataURL(blob);
    });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    detectionCanvas.width = 0;
    detectionCanvas.height = 0;
  }
}