import sharp from "sharp";
import { z } from "zod";
import { createHash } from "node:crypto";
import { DISEASES } from "../shared/diseases";
import type { CassetteKitProfile } from "../shared/cassette-kits";
import type { CassetteMappingReport, ImagePoint, ImageQuad, MappedCassetteWindow } from "../shared/cassette-mapping";
import { analyseLineEvidence } from "./line-evidence";
import { bounds, centroid, homography, insideUnit, polygonArea, project, UNIT_QUAD, validQuad } from "./cassette-mapping-geometry";

const VERSION = "novacheck-auto-map/3";
const digest = (v: string | Buffer) => createHash("sha256").update(v).digest("hex");
const normalise = (text: string) => text.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
const point = z.object({ x: z.number().finite().min(0).max(1), y: z.number().finite().min(0).max(1) }).strict();
const quad = z.tuple([point, point, point, point]);
const mappingSchema = z.object({
  cassetteCount: z.literal(1),
  cassetteCorners: quad,
  windows: z.array(z.object({
    windowId: z.string().trim().min(1).max(40).optional(),
    printedLabel: z.string().trim().min(1).max(40),
    labelQuad: quad,
    windowQuad: quad,
    stripQuad: quad,
    flowAxis: z.enum(["x", "y"]),
    markers: z.array(z.object({ text: z.enum(["C", "T", "IgM", "IgG", "CHL", "GON"]), point }).strict()).min(2).max(3),
  }).strict()).min(1).max(10),
}).strict();
type Observation = z.infer<typeof mappingSchema>;

export const MAPPING_INSTRUCTION = `
Also return optional "spatialMap" for DEVELOPMENTAL geometry, separate from the required reading.
Do not change your reading or invent geometry to complete this field. Return null if not confident,
multiple cassettes are present, any kit border is cropped, printed labels/markers are unreadable,
or the exposed strip cannot be distinguished from its plastic result-window border.
Schema: {"cassetteCount":1,"cassetteCorners":[{"x":0.1,"y":0.1},...4],
"windows":[{"printedLabel":"exact printed disease text","labelQuad":[...4 points],
"windowQuad":[...4 points],"stripQuad":[...4 points],"flowAxis":"y",
"markers":[{"text":"C","point":{"x":0.2,"y":0.3}},{"text":"T","point":{"x":0.2,"y":0.5}}]}]}.
Every coordinate is a fraction of the ORIGINAL displayed photo (x rightwards, y downwards).
For each quadrilateral order corners top-left, top-right, bottom-right, bottom-left in the
KIT'S upright printed orientation, even when the kit is rotated in the photo. Use this same
orientation for all quadrilaterals. cassetteCorners are the OUTER physical kit border;
windowQuad encloses the result-window recess; stripQuad encloses only exposed membrane.
labelQuad must enclose the named printed disease label spatially assigned to that window.
Exclude sample wells, ID/DATE text, grooves, reflections and printed labels from stripQuad.
markers.point is the centre of a PRINTED marker glyph beside the strip, not a visible band.
For CHL/GON, marker glyphs are C, CHL and GON; each target entry must contain its own target glyph.
Map each printed control and test position SEPARATELY, whether or not a coloured band is present.
A visible T/IgM/IgG band without C must NEVER be relabelled as C. Preserve the mapped empty C
position and the separate test position for that invalid window. Do the same for a fully empty
window. Missing coloured control bands are not missing printed markers and do not prevent mapping.
For the shared-control CHL/GON cassette, return two target entries (CHL and GON) with the SAME
windowId and identical physical windowQuad/stripQuad. Each entry has its own printed labelQuad;
map the shared C marker in both entries and only that entry's own CHL or GON marker. This is one
physical window, not two. Markers may be C, T, IgM, IgG, CHL or GON.
flowAxis is the progression of these printed positions in the strip's upright coordinates.
Transcribe every window, including missing-band windows, in the reading's label order.
Do not infer an STI, a marker, or a sample type from expected kit contents.
Use T OR the actual IgM/IgG markers, never invent both. C must be explicitly printed/readable.
`;

const LIMITATIONS = [
  "Developmental shadow mapping only: does not change infection results, validity or medication.",
  "OCR and coordinates are model observations; repeated calls to the same model are not independent sensors.",
  "Perspective normalisation is geometric only, not physical or clinical calibration.",
  "No verified manufacturer layout, optical reference calibration or diagnostic thresholds.",
  "Printed-position measurements may include artifacts and are not proof of a genuine control/test band.",
];
export function unavailableMapping(reason: string): CassetteMappingReport {
  return { version: VERSION, status: "unavailable", purpose: "developmental-shadow-only", reason, windows: [],
    calibration: { geometry: "unavailable", optical: "not-calibrated", manufacturerProfile: "not-verified" }, limitations: LIMITATIONS };
}
const distance = (a: ImagePoint, b: ImagePoint) => Math.hypot(a.x - b.x, a.y - b.y);

function observeBand(rawPasses: unknown[], label: string, marker: string): "seen" | "not-seen" | "uncertain" {
  const observations: boolean[] = [];
  for (const raw of rawPasses) {
    const zones = (raw as { zones?: unknown } | null)?.zones;
    if (zones === undefined) continue;
    if (!Array.isArray(zones)) return "uncertain";
    const matching = zones.filter(z => typeof z?.printedLabel === "string" && normalise(z.printedLabel) === normalise(label));
    if (matching.length !== 1) return "uncertain";
    const zone = matching[0];
    if (!Array.isArray(zone.visibleLinePositions) || typeof zone.controlLineVisible !== "boolean") return "uncertain";
    if (!zone.visibleLinePositions.every((p: unknown) => typeof p === "string")) return "uncertain";
    const positions: string[] = zone.visibleLinePositions.map((p: string) => p.trim().toLowerCase());
    if (new Set(positions).size !== positions.length || positions.some(p => !["c", "t", "igm", "igg", "chl", "gon"].includes(p)) ||
        zone.controlLineVisible !== positions.includes("c")) return "uncertain";
    observations.push(positions.includes(marker.toLowerCase()));
  }
  if (observations.length < 2 || !observations.every(v => v === observations[0])) return "uncertain";
  return observations[0] ? "seen" : "not-seen";
}

function strictDiseaseKey(label: string): string | null {
  const value = normalise(label);
  const found = DISEASES.find(d => [d.key, d.label, d.shortLabel, ...d.aliases].some(a => normalise(a) === value));
  if (found) return found.key;
  // Identity only: these do not enable new clinical targets or treatments.
  if (["hbsag", "hepatitisbsurfaceantigen"].includes(value)) return "hbsag";
  if (["hcv", "hepatitisc"].includes(value)) return "hcv";
  return null;
}

export function validateMappingObservation(value: unknown, expectedLabels: string[], allowSharedControl = false): Observation {
  const observation = mappingSchema.parse(value);
  const labels = observation.windows.map(w => normalise(w.printedLabel));
  if (new Set(labels).size !== labels.length || labels.length !== expectedLabels.length ||
      labels.some((l, i) => l !== normalise(expectedLabels[i]))) throw new Error("Label inventory mismatch");
  if (allowSharedControl) {
    const byLabel = new Map(observation.windows.map(w => [normalise(w.printedLabel), w]));
    const chl = byLabel.get("chl"), gon = byLabel.get("gon");
    if (!chl || !gon || observation.windows.length !== 2 ||
        !chl.windowId || chl.windowId !== gon.windowId ||
        JSON.stringify(chl.windowQuad) !== JSON.stringify(gon.windowQuad) ||
        JSON.stringify(chl.stripQuad) !== JSON.stringify(gon.stripQuad) ||
        chl.flowAxis !== gon.flowAxis ||
        !chl.markers.some(m => m.text === "C") || !chl.markers.some(m => m.text === "CHL") ||
        chl.markers.some(m => m.text === "GON") ||
        !gon.markers.some(m => m.text === "C") || !gon.markers.some(m => m.text === "GON") ||
        gon.markers.some(m => m.text === "CHL")) throw new Error("Shared-control target mapping is ambiguous");
    const chlControl = chl.markers.find(m => m.text === "C")!.point;
    const gonControl = gon.markers.find(m => m.text === "C")!.point;
    if (distance(chlControl, gonControl) > 0.02) throw new Error("Shared control position disagrees");
    const stripTransform = homography(chl.stripQuad, UNIT_QUAD);
    const markerFraction = (entry: Observation["windows"][number], name: "CHL" | "GON") => {
      const marker = entry.markers.find(m => m.text === name)!;
      const projected = project(stripTransform, marker.point);
      return entry.flowAxis === "y" ? projected.y : projected.x;
    };
    if (Math.abs(markerFraction(chl, "CHL") - markerFraction(gon, "GON")) < 0.1) {
      throw new Error("Shared target marker positions overlap");
    }
  }
  if (!validQuad(observation.cassetteCorners) || polygonArea(observation.cassetteCorners) < 0.04) throw new Error("Cassette border is ambiguous");
  const cassetteTransform = homography(observation.cassetteCorners, UNIT_QUAD);
  const regions = observation.windows.map(w => bounds(w.windowQuad.map(p => project(cassetteTransform, p)) as ImageQuad));
  for (let i = 0; i < observation.windows.length; i++) {
    const w = observation.windows[i];
    for (const q of [w.labelQuad, w.windowQuad, w.stripQuad]) {
      if (!validQuad(q) || !q.every(p => insideUnit(project(cassetteTransform, p)))) throw new Error("Invalid cassette region");
    }
    const windowTransform = homography(w.windowQuad, UNIT_QUAD);
    if (!w.stripQuad.every(p => insideUnit(project(windowTransform, p)))) throw new Error("Strip is not inside its result window");
    const names = w.markers.map(m => m.text);
    if (new Set(names).size !== names.length || !names.includes("C") ||
        (names.includes("T") && (names.includes("IgM") || names.includes("IgG"))) ||
        (names.includes("CHL") && names.includes("GON"))) throw new Error("Ambiguous printed markers");
    const stripTransform = homography(w.stripQuad, UNIT_QUAD);
    const fractions = w.markers.map(m => {
      if (!insideUnit(project(cassetteTransform, m.point))) throw new Error("Printed marker outside kit");
      const p = project(stripTransform, m.point);
      const fraction = w.flowAxis === "y" ? p.y : p.x;
      const lateral = w.flowAxis === "y" ? p.x : p.y;
      if (fraction < 0.04 || fraction > 0.96 || lateral < -2 || lateral > 3 || (lateral >= 0 && lateral <= 1)) {
        throw new Error("Printed marker does not align beside the strip");
      }
      return fraction;
    });
    for (let a = 0; a < fractions.length; a++) for (let b = a + 1; b < fractions.length; b++) {
      if (Math.abs(fractions[a] - fractions[b]) < 0.10) throw new Error("Printed marker positions overlap");
    }
    const labelCentre = project(cassetteTransform, centroid(w.labelQuad));
    const repeatedSharedWindow = allowSharedControl && observation.windows.some((other, otherIndex) =>
      otherIndex !== i && Boolean(w.windowId) && other.windowId === w.windowId,
    );
    if (!repeatedSharedWindow) {
      const distances = observation.windows.map(other => distance(labelCentre, project(cassetteTransform, centroid(other.windowQuad))));
      if (distances.some((d, other) => other !== i && d <= distances[i] + 0.005)) throw new Error("Text-to-window association is ambiguous");
    }
    for (let j = 0; j < i; j++) {
      const a = regions[i], b = regions[j];
      const intersection = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
        Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
      if (intersection > Math.min(a.width * a.height, b.width * b.height) * 0.1) {
        const first = observation.windows[i], second = observation.windows[j];
        const samePhysicalWindow = allowSharedControl && first.windowId && first.windowId === second.windowId &&
          JSON.stringify(first.windowQuad) === JSON.stringify(second.windowQuad) &&
          JSON.stringify(first.stripQuad) === JSON.stringify(second.stripQuad);
        if (!samePhysicalWindow) throw new Error("Result windows overlap");
      }
    }
  }
  return observation;
}

function mapsAgree(a: Observation, b: Observation): boolean {
  const sameQuad = (qa: ImageQuad, qb: ImageQuad) => qa.every((p, i) => distance(p, qb[i]) <= 0.025);
  return sameQuad(a.cassetteCorners, b.cassetteCorners) && a.windows.every((w, i) => {
    const other = b.windows[i];
    return other && normalise(w.printedLabel) === normalise(other.printedLabel) &&
      (w.windowId ?? normalise(w.printedLabel)) === (other.windowId ?? normalise(other.printedLabel)) &&
      w.flowAxis === other.flowAxis &&
      sameQuad(w.labelQuad, other.labelQuad) && sameQuad(w.windowQuad, other.windowQuad) && sameQuad(w.stripQuad, other.stripQuad) &&
      w.markers.length === other.markers.length &&
      w.markers.every(m => other.markers.some(o => o.text === m.text && distance(m.point, o.point) <= 0.02));
  });
}

export function agreeMappingObservations(rawPasses: unknown[], expectedLabels: string[], allowSharedControl = false): Observation {
  const candidates: Observation[] = [];
  for (const raw of rawPasses) {
    const supplied = (raw as { spatialMap?: unknown } | null)?.spatialMap;
    if (supplied === null || supplied === undefined) continue;
    // Supplied malformed/conflicting evidence cannot be silently voted away.
    candidates.push(validateMappingObservation(supplied, expectedLabels, allowSharedControl));
  }
  if (candidates.length < 2) throw new Error("Two complete mapping observations are required");
  if (!candidates.slice(1).every(candidate => mapsAgree(candidates[0], candidate))) throw new Error("Mapping observations disagree");
  return candidates[0];
}

function rectifyStrip(data: Buffer, width: number, height: number, channels: number, corners: ImageQuad, flowAxis: "x" | "y") {
  const outWidth = flowAxis === "y" ? 80 : 320;
  const outHeight = flowAxis === "y" ? 320 : 80;
  const pixels = Buffer.alloc(outWidth * outHeight * 3);
  const transform = homography(UNIT_QUAD, corners);
  for (let y = 0; y < outHeight; y++) for (let x = 0; x < outWidth; x++) {
    const p = project(transform, { x: x / (outWidth - 1), y: y / (outHeight - 1) });
    const sx = Math.max(0, Math.min(width - 1, p.x * (width - 1)));
    const sy = Math.max(0, Math.min(height - 1, p.y * (height - 1)));
    const x0 = Math.floor(sx), y0 = Math.floor(sy), x1 = Math.min(width - 1, x0 + 1), y1 = Math.min(height - 1, y0 + 1);
    const dx = sx - x0, dy = sy - y0;
    for (let c = 0; c < 3; c++) {
      const a = data[(y0 * width + x0) * channels + c] * (1 - dx) + data[(y0 * width + x1) * channels + c] * dx;
      const b = data[(y1 * width + x0) * channels + c] * (1 - dx) + data[(y1 * width + x1) * channels + c] * dx;
      pixels[(y * outWidth + x) * 3 + c] = Math.round(a * (1 - dy) + b * dy);
    }
  }
  return { pixels, width: outWidth, height: outHeight };
}

export async function buildAutomaticCassetteMapping(
  image: string,
  observations: unknown[],
  expectedLabels: string[],
  kitProfile?: CassetteKitProfile,
): Promise<CassetteMappingReport> {
  let observation: Observation;
  const allowSharedControl = kitProfile?.layout === "shared-control-dual-target";
  try { observation = agreeMappingObservations(observations, expectedLabels, allowSharedControl); }
  catch { return unavailableMapping("Complete, consistent borders, text, strip areas and printed markers could not be established."); }
  try {
    const match = image.match(/^data:image\/(?:png|jpeg|jpg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
    if (!match) throw new Error("Unsupported image");
    const bytes = Buffer.from(match[1], "base64");
    if (bytes.length > 6_300_000) throw new Error("Image too large");
    const decoder = sharp(bytes, { limitInputPixels: 12_000_000, failOn: "warning", animated: false });
    const metadata = await decoder.metadata();
    if (!["png", "jpeg", "webp"].includes(metadata.format ?? "") || (metadata.pages ?? 1) !== 1) throw new Error("Unsupported image");
    const { data, info } = await decoder.rotate().flatten({ background: "#ffffff" }).toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const cassetteTransform = homography(observation.cassetteCorners, UNIT_QUAD);
    const windows: MappedCassetteWindow[] = [];
    for (const w of observation.windows) {
      const span = bounds(w.stripQuad);
      if (Math.max(span.width * info.width, span.height * info.height) < 48 ||
          Math.min(span.width * info.width, span.height * info.height) < 8) throw new Error("Insufficient source resolution");
      const rectified = rectifyStrip(data, info.width, info.height, info.channels, w.stripQuad, w.flowAxis);
      const png = await sharp(rectified.pixels, { raw: { width: rectified.width, height: rectified.height, channels: 3 } }).png().toBuffer();
      const stripTransform = homography(w.stripQuad, UNIT_QUAD);
      const markers: MappedCassetteWindow["markers"] = [];
      const fractions = w.markers.map(marker => {
        const p = project(stripTransform, marker.point);
        return w.flowAxis === "y" ? p.y : p.x;
      });
      for (const marker of w.markers) {
        const position = project(stripTransform, marker.point);
        const fraction = w.flowAxis === "y" ? position.y : position.x;
        const nearestOther = Math.min(...fractions.filter(f => Math.abs(f - fraction) > 1e-6).map(f => Math.abs(f - fraction)));
        // Symmetric, disjoint regions: neither marker can search its neighbour's
        // band, including when only T is visible and C is completely empty.
        const halfSpan = Math.min(0.15, fraction, 1 - fraction, nearestOther * 0.45);
        const region = w.flowAxis === "y"
          ? { x: 0, y: fraction - halfSpan, width: 1, height: 2 * halfSpan }
          : { x: fraction - halfSpan, y: 0, width: 2 * halfSpan, height: 1 };
        let measurement: MappedCassetteWindow["markers"][number]["measurement"] = null;
        // Background must fit on both sides; no inferred control/test locations.
        const axisPixels = Math.floor(2 * halfSpan * (w.flowAxis === "y" ? rectified.height : rectified.width));
        if (axisPixels >= 24) {
          const m = await analyseLineEvidence({ image: `data:image/png;base64,${png.toString("base64")}`, region,
            orientation: w.flowAxis === "y" ? "horizontal" : "vertical", channel: "darkness" });
          measurement = { status: m.status, contrast: m.contrast, backgroundNoise: m.backgroundNoise, signalToNoise: m.signalToNoise,
            spatialSupport: m.spatialSupport, stabilityCount: m.stabilityCount, flags: m.flags };
        }
        markers.push({ text: marker.text, role: marker.text === "C" ? "control" : "test",
          printedPoint: marker.point, stripFraction: fraction, measurementRegion: region,
          bandObservation: observeBand(observations, w.printedLabel, marker.text), measurement });
      }
      windows.push({ windowId: w.windowId ?? normalise(w.printedLabel), printedLabel: w.printedLabel, diseaseKey: strictDiseaseKey(w.printedLabel), labelQuad: w.labelQuad,
        windowQuad: w.windowQuad, stripQuad: w.stripQuad,
        cassetteRegion: bounds(w.stripQuad.map(p => project(cassetteTransform, p)) as ImageQuad), flowAxis: w.flowAxis, markers });
    }
    const bodyBounds = bounds(observation.cassetteCorners);
    const report = {
      version: VERSION, status: "mapped" as const, purpose: "developmental-shadow-only" as const,
      imageHash: digest(bytes), imageSize: { width: info.width, height: info.height },
      cassetteCorners: observation.cassetteCorners,
      margins: { left: bodyBounds.x, top: bodyBounds.y, right: 1 - bodyBounds.x - bodyBounds.width, bottom: 1 - bodyBounds.y - bodyBounds.height },
      windows, calibration: { geometry: "image-derived" as const, optical: "not-calibrated" as const, manufacturerProfile: "not-verified" as const },
      limitations: LIMITATIONS,
    };
    return { ...report, reportHash: digest(JSON.stringify(report)) };
  } catch { return unavailableMapping("Image resolution or geometry could not support safe developmental measurements."); }
}
