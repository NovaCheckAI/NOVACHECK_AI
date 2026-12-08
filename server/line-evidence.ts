import sharp from "sharp";
import { createHash } from "node:crypto";
import { z } from "zod";
import type { EvidenceInput, EvidenceReport } from "../shared/line-evidence";

export const LINE_EVIDENCE_VERSION = "novacheck-line-stability/1";
const PARAMETERS = { minimumContrast: 3, minimumSignalToNoise: 2.5, requiredStableVariants: 8, requiredSpatialSegments: 4 };
const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
const rounded = (value: number) => Math.round(value * 1000) / 1000;
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length % 2 ? sorted[Math.floor(sorted.length / 2)] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
};
const finiteFraction = z.number().finite().min(0).max(1);
export const evidenceInputSchema = z.object({
  image: z.string().max(4_200_000).regex(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/),
  region: z.object({ x: finiteFraction, y: finiteFraction, width: z.number().finite().min(0.03).max(1), height: z.number().finite().min(0.03).max(1) }).strict()
    .refine(r => r.x + r.width <= 1.000001 && r.y + r.height <= 1.000001, "Region must be inside the image"),
  orientation: z.enum(["horizontal", "vertical"]),
  channel: z.enum(["darkness", "magenta"]),
}).strict();

// Public demo measurements: never emits infection results or treatment.
export async function analyseLineEvidence(rawInput: unknown): Promise<EvidenceReport> {
  const input: EvidenceInput = evidenceInputSchema.parse(rawInput);
  const bytes = Buffer.from(input.image.split(",")[1], "base64");
  if (bytes.length > 3_000_000) throw new Error("Image must be at most 3 MB");
  const decoder = sharp(bytes, { limitInputPixels: 8_000_000, failOn: "warning", animated: false });
  const metadata = await decoder.metadata();
  if (!["png", "jpeg", "webp"].includes(metadata.format ?? "") || (metadata.pages ?? 1) !== 1) {
    throw new Error("Use a single-frame PNG, JPEG or WebP");
  }
  const { data, info } = await decoder.rotate().flatten({ background: "#ffffff" }).toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const left = Math.floor(input.region.x * width);
  const top = Math.floor(input.region.y * height);
  const cropWidth = Math.min(width - left, Math.floor(input.region.width * width));
  const cropHeight = Math.min(height - top, Math.floor(input.region.height * height));
  if (cropWidth < 24 || cropHeight < 24) throw new Error("Selected window must be at least 24 × 24 pixels");
  const horizontal = input.orientation === "horizontal";
  const across = horizontal ? cropWidth : cropHeight;
  const axis = horizontal ? cropHeight : cropWidth;
  const profiles: number[][] = Array.from({ length: 5 }, () => []);
  const start = Math.floor(across * 0.1);
  const end = Math.ceil(across * 0.9);
  let clipped = 0;
  let sampled = 0;
  for (let a = 0; a < axis; a++) {
    const sums = [0, 0, 0, 0, 0];
    const counts = [0, 0, 0, 0, 0];
    for (let b = start; b < end; b++) {
      const x = left + (horizontal ? b : a);
      const y = top + (horizontal ? a : b);
      const at = (y * width + x) * channels;
      const r = data[at], g = data[at + 1], blue = data[at + 2];
      const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * blue;
      if (luminance >= 253 || luminance <= 2) clipped++;
      sampled++;
      const signal = input.channel === "darkness" ? 255 - luminance : (r + blue) / 2 - g;
      const segment = Math.min(4, Math.floor((b - start) * 5 / (end - start)));
      sums[segment] += signal;
      counts[segment]++;
    }
    for (let s = 0; s < 5; s++) profiles[s].push(sums[s] / counts[s]);
  }
  const profile = Array.from({ length: axis }, (_, i) => profiles.reduce((sum, p) => sum + p[i], 0) / 5);
  const halfBand = Math.max(1, Math.round(axis * 0.018));
  const measure = (p: number[], centre: number, half: number, gap: number) => {
    const signal: number[] = [], background: number[] = [], differences: number[] = [];
    for (let i = centre - half; i <= centre + half; i++) signal.push(p[i]);
    for (let side = -1; side <= 1; side += 2) {
      const values: number[] = [];
      for (let d = half + gap; d < half + gap + half * 3 + 2; d++) {
        const at = centre + side * d;
        if (at >= 0 && at < p.length) { background.push(p[at]); values.push(p[at]); }
      }
      for (let i = 1; i < values.length; i++) differences.push(Math.abs(values[i] - values[i - 1]));
    }
    const base = median(background);
    // Adjacent differences limit gradient sensitivity; floor is an engineering
    // noise scale, NOT a clinical probability or validated assay threshold.
    const noise = Math.max(1, median(differences) * 1.4826);
    const contrast = median(signal) - base;
    return { contrast, noise, snr: contrast / noise };
  };
  const margin = Math.max(Math.ceil(axis * 0.22), halfBand * 7 + 4);
  if (margin * 2 >= axis) throw new Error("Window too short for a band and independent background. Select a larger window.");
  let best = -Infinity;
  let peakCandidates: number[] = [];
  for (let at = margin; at < axis - margin; at++) {
    const m = measure(profile, at, halfBand, halfBand + 1);
    if (m.contrast > best + 0.000001) { best = m.contrast; peakCandidates = [at]; }
    else if (Math.abs(m.contrast - best) <= 0.000001) peakCandidates.push(at);
  }
  // Centre the first contiguous best-score plateau, not its leading edge.
  // Never average disconnected candidate bands into a fictitious middle band.
  const firstPlateau = [peakCandidates[0]];
  for (let i = 1; i < peakCandidates.length && peakCandidates[i] === peakCandidates[i - 1] + 1; i++) firstPlateau.push(peakCandidates[i]);
  const peak = Math.round(median(firstPlateau));
  const base = measure(profile, peak, halfBand, halfBand + 1);
  const supported = (m: { contrast: number; snr: number }) => m.contrast >= PARAMETERS.minimumContrast && m.snr >= PARAMETERS.minimumSignalToNoise;
  const perturbations: EvidenceReport["perturbations"] = [];
  for (const offset of [-1, 0, 1]) for (const scale of [0.75, 1, 1.25]) {
    const m = measure(profile, peak + offset, Math.max(1, Math.round(halfBand * scale)), halfBand + 1);
    perturbations.push({ offset, scale, contrast: rounded(m.contrast), signalToNoise: rounded(m.snr), supported: supported(m) });
  }
  const spatialSupport = profiles.filter(p => supported(measure(p, peak, halfBand, halfBand + 1))).length;
  const stabilityCount = perturbations.filter(p => p.supported).length;
  const flags: string[] = [];
  if (clipped / sampled > 0.35) flags.push("More than 35% of sampled pixels are near black/white clipping.");
  if (spatialSupport < PARAMETERS.requiredSpatialSegments && supported(base)) flags.push("Signal is not supported across at least four of five band segments.");
  if (stabilityCount < PARAMETERS.requiredStableVariants && supported(base)) flags.push("Signal depends on the exact measurement boundaries.");
  const status: EvidenceReport["status"] = clipped / sampled > 0.35 ? "capture-limited"
    : !supported(base) ? "no-localised-signal"
    : stabilityCount >= PARAMETERS.requiredStableVariants && spatialSupport >= PARAMETERS.requiredSpatialSegments ? "stable-signal" : "fragile-signal";
  const explanations = {
    "capture-limited": "Pixel clipping limits this measurement. Recapture under controlled lighting.",
    "no-localised-signal": "No localised signal met the demonstrator's engineering thresholds in the searched area. This is NOT a negative test result.",
    "stable-signal": "A localised signal met the demonstrator's perturbation and spatial checks. This does NOT identify a genuine assay band or a positive infection.",
    "fragile-signal": "A candidate signal was measured, but spatial support or boundary stability was insufficient. This is NOT an invalid assay result.",
  };
  const result = {
    algorithmVersion: LINE_EVIDENCE_VERSION,
    purpose: "developmental-measurement-only" as const,
    imageHash: hash(bytes),
    inputHash: hash(JSON.stringify({ imageHash: hash(bytes), region: input.region, orientation: input.orientation, channel: input.channel, version: LINE_EVIDENCE_VERSION })),
    imageSize: { width, height }, region: input.region, orientation: input.orientation, channel: input.channel,
    status, profile: profile.map(rounded), peakFraction: rounded(peak / axis),
    contrast: rounded(base.contrast), backgroundNoise: rounded(base.noise), signalToNoise: rounded(base.snr),
    spatialSupport, perturbations, stabilityCount, flags, explanation: explanations[status],
    parameters: PARAMETERS,
    limitations: [
      "User-selected region; no kit identification, control validation, assay timing or clinical interpretation.",
      "Stable printing, scratches and other artifacts can pass; absent signal does not exclude infection.",
      "Engineering thresholds are uncalibrated. No sensitivity, specificity or diagnostic confidence is established.",
      "No patient records, image storage, AI calls or treatment changes. Hashes identify data; they do not authenticate capture provenance.",
    ],
  };
  return { ...result, reportHash: hash(JSON.stringify(result)) };
}
