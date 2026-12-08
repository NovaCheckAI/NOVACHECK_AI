import OpenAI from "openai";
import { DISEASES, DISEASE_KEYS, SCANNABLE_DISEASES, normaliseDiseaseKey, type ResultValue } from "@shared/diseases";
import type { ScanBandEvidence } from "@shared/scan-evidence";
import type { CassetteMappingReport } from "../shared/cassette-mapping";
import { buildAutomaticCassetteMapping, MAPPING_INSTRUCTION, unavailableMapping } from "./cassette-mapping";
import type { CassetteKitProfile } from "@shared/cassette-kits";

export interface CassetteReading {
  isCassette: boolean;
  controlLine: "valid" | "invalid";
  panelName: string;
  cassetteType: "single" | "multiplex";
  windowCount: number;
  abbreviationCount: number;
  lineCount: number;
  printedAbbreviations: string[];
  confidence: number; // 0..1 overall confidence
  detected: string[]; // only supported diseases actually found on this cassette
  results: Record<string, ResultValue>; // only diseases actually found on this cassette
  notes?: string;
}

const supportedList = SCANNABLE_DISEASES.map((target) => {
  const disease = DISEASES.find((entry) => entry.key === target.key)!;
  return `- "${target.key}": ${target.fullName} (printed label: ${target.abbreviation}; also called: ${disease.aliases.join(", ")})`;
}).join("\n");

const SYSTEM_PROMPT = `You are a medical laboratory assistant that reads photographs of lateral-flow rapid test cassettes. You must analyse the image and report what you see.

You can only report on these supported infections (use the exact key on the left):
${supportedList}

Read the cassette structure before reading results. Recognising a kit is separate
from validating its results. A clearly photographed empty or unused cassette is
still a cassette: inventory its disease windows and mark missing-control zones
INVALID. Do not invent bands to make it valid. If the kit or labels cannot be
read because of blur, shadows, or cropping, report low confidence instead.
CRITICAL TEXT READING AND WINDOW MAPPING:
- First read the printed disease abbreviations as text. Transcribe each label exactly as printed in "printedAbbreviations", preserving letters, digits, and meaningful hyphens.
- Match each label to its window by spatial alignment: a label above or below a window matches the window in the same vertical column (same horizontal center); a label beside a window matches the window in the same horizontal row (same vertical center).
- Do not require labels and windows to share a row when the label is printed above the window. Do not map by guessed disease order, band result, or expected kit contents.
- Return both lists in the same visual order: left-to-right for side-by-side windows with labels above them; top-to-bottom for stacked windows; for a grid, top-to-bottom by row and left-to-right within each row. Each zone's "printedLabel" must match its spatially aligned abbreviation.
- If an abbreviation is unreadable or its matching result window cannot be identified unambiguously, do not guess: set confidence below 0.55 so the image is rejected for retake.
1. Count physical result windows in "windowCount"; count pathogen targets in "abbreviationCount". These counts can differ when one physical window has more than one target line.
2. Read every printed disease name or abbreviation and return one zone per pathogen target. If targets share one physical window, give their zones the same "windowId". Do not count C, T, S, IgM, IgG, ID, or DATE as disease abbreviations.
3. Count every clearly visible coloured result line in all windows (including control lines) in "lineCount". Do not count shadows, borders, wells, reflections, printed letters, or the printed C marker as lines.
4. Return one "zone" object for EVERY labelled disease target, including negative and invalid targets with no bands. Never omit a target because its control is missing. If a printed disease is not supported, keep its zone with diseaseKey set to null; it will not be shown to the patient.
5. For each zone, inspect the actual result window, not the printed label area. Set "controlLineVisible" to true ONLY if a coloured horizontal band is visibly present in the control-line position. The printed letter "C" by itself is NOT a control line. White space, a grey groove, glare, a shadow, or a reflection is NOT a line.
6. List actual coloured bands in "visibleLinePositions" using their printed marker: "C", "T", "IgM", "IgG", "CHL", or "GON". For the urethral Chlamydia/Gonorrhoea kit, CHL and GON are distinct target positions in the SAME physical window with one shared C control. For each target zone, include C and that target's own marker only; never copy the other target marker into its zone. A line at CHL does not imply GON, and a line at GON does not imply CHL. A faint or pale coloured band aligned with a test row still counts as present, even when lighter than C.
7. A zone is INVALID whenever its required C control is absent or cannot be confirmed, even if a test band is visible. A zone is POSITIVE only when C and that disease's own target position are visible. A zone is NEGATIVE only when C is visible and there is clearly no coloured band at that disease's target position. For the shared-control Chlamydia/Gonorrhoea window, independently classify CHL and GON against their own printed positions. If a possible faint mark cannot be confidently distinguished from background or aligned to a row, do not call the zone negative: lower confidence below 0.55 so the reading is rejected for retake. The server derives the result from these positions.
For HIV and syphilis/TP windows with printed C and T positions, a clearly visible C band with no T band is a valid NEGATIVE result. The absence of a T band does not make the control invalid. A faint or pale T band still counts as present and positive with C. If a possible faint test line is ambiguous, do not call it negative; set confidence below 0.55 so the reading is rejected for retake.
8. The cassette control is valid only if every required zone has a clearly visible coloured control band. If even one control band is absent or ambiguous, set controlLine to "invalid". For a clearly visible empty window use controlLineVisible:false, visibleLinePositions:[], result:"invalid". Confidence measures certainty in kit identification, disease inventory, and the observations, NOT whether the test is valid. Do not lower confidence solely because you can clearly see a missing control.
9. Set cassetteType to "single" for one pathogen target and "multiplex" for two or more targets.
10. If the image is not a rapid test cassette at all (e.g. a face, random object, or blank photo), set isCassette to false.

Respond ONLY with a JSON object of this exact shape:
{
  "isCassette": boolean,
  "controlLine": "valid" | "invalid",
  "panelName": string,               // e.g. "Female STI 4-panel" or your best description
  "cassetteType": "single" | "multiplex",
  "windowCount": number,
  "abbreviationCount": number,
  "lineCount": number,
  "printedAbbreviations": string[],    // exact visible text in spatial order
  "zones": [
    {
      "printedLabel": string,          // exact disease abbreviation for this target
      "windowId": string,              // same physical window shares the same ID across target zones
      "diseaseKey": string | null,
      "controlLineVisible": boolean,
      "visibleLinePositions": string[], // printed line markers; for shared-window kit the target marker is CHL or GON
      "result": "positive" | "negative" | "invalid"
    }
  ],
  "confidence": number,              // 0 to 1, your overall confidence in the reading
  "notes": string                    // short explanation of what you saw
}`;

function buildTargetSystemPrompt(target: (typeof DISEASES)[number]): string {
  return `You are a medical laboratory assistant reading one selected disease window in a lateral-flow cassette photo.

Selected target: "${target.label}" (key "${target.key}"; printed aliases: ${target.aliases.join(", ")}).
The photo may be a crop of a larger cassette, and other disease windows may be visible. Read ONLY the window whose printed label matches the selected target or one of its aliases. Do not require the full cassette body or a complete inventory of unrelated windows. Never substitute another disease window.

Read the target abbreviation as printed text. Match it to its result window by spatial alignment: same horizontal center when the label is above or below the window, or same vertical center when the label is beside it. Do not infer the match from expected disease order. The target label and its own result window must both be readable. If you cannot confidently identify that exact target window, return low confidence; do not guess. Inspect the printed C/T or IgM/IgG row markers and compare the vertical center of each coloured band to those rows. A faint or pale coloured test-row band counts as present even when lighter than C. The printed C marker itself is not a band.

For HIV and syphilis windows with C and T rows, a clearly visible coloured band aligned with C and no band aligned with T is a valid NEGATIVE result. Absence of T never makes a visible C control invalid. A faint or pale coloured line at T still counts as POSITIVE with C, even when much lighter than the control band. For all targets, a missing or uncertain C control is INVALID; C plus a visible disease-specific test row is POSITIVE; C with clearly no coloured line at any test row is NEGATIVE. If a possible faint test line is ambiguous, do not call it negative; set confidence below 0.55 so the reading is rejected for retake.

Return exactly one zone for the selected target window. Set windowCount and abbreviationCount to 1, cassetteType to "single", and printedAbbreviations to the exact disease label printed for that selected window. Set diseaseKey to "${target.key}". lineCount counts only actual coloured bands in the selected window. Confidence measures certainty in the target label and its observed band positions, not whether the result is positive or negative.

Respond ONLY with a JSON object of this exact shape:
{
  "isCassette": boolean,
  "controlLine": "valid" | "invalid",
  "panelName": string,
  "cassetteType": "single",
  "windowCount": 1,
  "abbreviationCount": 1,
  "lineCount": number,
  "printedAbbreviations": [string],
  "zones": [
    {
      "printedLabel": string,
      "diseaseKey": "${target.key}",
      "controlLineVisible": boolean,
      "visibleLinePositions": string[],
      "result": "positive" | "negative" | "invalid"
    }
  ],
  "confidence": number,
  "notes": string
}`;
}

function pixelEvidenceInstruction(evidence?: ScanBandEvidence): string {
  if (!evidence?.candidates.length) return "";
  const candidates = evidence.candidates.map((candidate) =>
    `x ${Math.round(candidate.x0 * 1000) / 10}-${Math.round(candidate.x1 * 1000) / 10}%, y ${Math.round(candidate.y0 * 1000) / 10}-${Math.round(candidate.y1 * 1000) / 10}%`,
  ).join("; ");
  return ` A separate pixel scan of this same crop found possible red/magenta horizontal strokes at these normalized coordinates (x from left, y from top): ${candidates}. These are location hints only, not results. Match each candidate against the visible cassette window and its printed C/T/IgM/IgG markers; ignore candidates outside result windows, including printed text or reflections. If a candidate is visibly a colored band inside a result window, include the matching printed row in visibleLinePositions. Do not infer a result from coordinates alone.`;
}

/** Reconstruct a clear side-by-side panel from independent pixel band locations. */
export function readHorizontalPanelFromPixelEvidence(
  rawPasses: unknown[],
  evidence?: ScanBandEvidence,
): CassetteReading | undefined {
  if (!evidence || evidence.width < 1 || evidence.height < 1 ||
      evidence.candidates.length < 2 || evidence.candidates.length > 24) return undefined;

  const passes: Array<{ raw: any; reading: CassetteReading }> = [];
  for (const raw of rawPasses) {
    try {
      passes.push({ raw, reading: normaliseReading(raw) });
    } catch {
      return undefined;
    }
  }
  const first = passes[0]?.reading;
  if (!first || passes.length < 2 || first.cassetteType !== "multiplex" ||
      first.windowCount !== first.printedAbbreviations.length ||
      first.detected.length !== first.windowCount) return undefined;

  const inventory = JSON.stringify({
    labels: first.printedAbbreviations.map(normalisePrintedText),
    detected: first.detected,
  });
  for (const pass of passes) {
    const reading = pass.reading;
    if (reading.cassetteType !== "multiplex" || reading.windowCount !== first.windowCount ||
        JSON.stringify({
          labels: reading.printedAbbreviations.map(normalisePrintedText),
          detected: reading.detected,
        }) !== inventory) return undefined;
  }

  const diseaseKeys = first.printedAbbreviations.map(normaliseDiseaseKey);
  if (diseaseKeys.some((key) => !key || !DISEASE_KEYS.includes(key as (typeof DISEASE_KEYS)[number])) ||
      diseaseKeys.some((key, index) => key !== first.detected[index]) ||
      new Set(diseaseKeys).size !== first.windowCount) return undefined;

  const candidates = evidence.candidates;
  if (candidates.some(({ x0, x1, y0, y1 }) =>
    ![x0, x1, y0, y1].every((value) => Number.isFinite(value) && value >= 0 && value <= 1) ||
    x0 >= x1 || y0 >= y1 || x1 - x0 < 0.008 || x1 - x0 > 0.18 ||
    y1 - y0 < 0.002 || y1 - y0 > 0.08,
  )) return undefined;

  const medianHeight = candidates.map((candidate) => candidate.y1 - candidate.y0)
    .sort((a, b) => a - b)[Math.floor(candidates.length / 2)];
  const rowTolerance = Math.max(0.012, Math.min(0.03, medianHeight * 0.7));
  const rows: Array<{ candidates: typeof candidates; centerY: number }> = [];
  for (const candidate of [...candidates].sort((a, b) =>
    (a.y0 + a.y1) - (b.y0 + b.y1) || a.x0 - b.x0,
  )) {
    const centerY = (candidate.y0 + candidate.y1) / 2;
    const row = rows.find((group) => Math.abs(group.centerY - centerY) <= rowTolerance);
    if (row) {
      row.candidates.push(candidate);
      row.centerY = row.candidates.reduce((sum, item) => sum + (item.y0 + item.y1) / 2, 0) /
        row.candidates.length;
    } else {
      rows.push({ candidates: [candidate], centerY });
    }
  }
  rows.sort((a, b) => a.centerY - b.centerY);

  const controlRow = rows[0];
  if (!controlRow || controlRow.candidates.length !== first.windowCount) return undefined;
  const columns = controlRow.candidates.map((candidate) => (candidate.x0 + candidate.x1) / 2)
    .sort((a, b) => a - b);
  const gaps = columns.slice(1).map((center, index) => center - columns[index]);
  const minimumGap = Math.min(...gaps);
  if (gaps.some((gap) => gap < 0.08)) return undefined;
  const columnTolerance = Math.min(0.075, Math.max(0.025, minimumGap * 0.3));
  const testColumns = new Set<number>();

  for (const row of rows.slice(1)) {
    if (row.centerY <= controlRow.centerY + rowTolerance) return undefined;
    const rowColumns = new Set<number>();
    for (const candidate of row.candidates) {
      const centerX = (candidate.x0 + candidate.x1) / 2;
      let nearest = -1;
      let nearestDistance = Number.POSITIVE_INFINITY;
      columns.forEach((column, index) => {
        const distance = Math.abs(column - centerX);
        if (distance < nearestDistance) {
          nearest = index;
          nearestDistance = distance;
        }
      });
      if (nearest < 0 || nearestDistance > columnTolerance || rowColumns.has(nearest)) return undefined;
      rowColumns.add(nearest);
      testColumns.add(nearest);
    }
  }

  const results = Object.fromEntries(diseaseKeys.map((key, index) => [
    key,
    testColumns.has(index) ? "positive" : "negative",
  ])) as Record<string, ResultValue>;
  return {
    isCassette: true,
    controlLine: "valid",
    panelName: first.panelName,
    cassetteType: "multiplex",
    windowCount: first.windowCount,
    abbreviationCount: first.abbreviationCount,
    lineCount: candidates.length,
    printedAbbreviations: [...first.printedAbbreviations],
    confidence: Math.min(...passes.map(({ reading }) => reading.confidence)),
    detected: [...first.detected],
    results,
    notes: "Window labels agreed across independent reads; results were derived from colored band positions in the image.",
  };
}
export async function readCassetteImage(imageDataUrl: string, targetDiseaseKey?: string, bandEvidence?: ScanBandEvidence): Promise<CassetteReading> {
  return readCassetteImageCore(imageDataUrl, targetDiseaseKey, bandEvidence);
}

// Sidecar stays OUTSIDE the signed clinical reading, so shadow measurements
// neither change result decisions nor break clinician proof verification.
export async function readCassetteImageWithMapping(
  imageDataUrl: string,
  bandEvidence?: ScanBandEvidence,
  kitProfile?: CassetteKitProfile,
): Promise<{ reading: CassetteReading; mapping: CassetteMappingReport }> {
  let mapping = unavailableMapping("No complete mapping observation was available.");
  const reading = await readCassetteImageCore(imageDataUrl, undefined, bandEvidence, report => { mapping = report; }, kitProfile);
  return { reading, mapping };
}

async function readCassetteImageCore(
  imageDataUrl: string, targetDiseaseKey?: string, bandEvidence?: ScanBandEvidence,
  mappingObserver?: (report: CassetteMappingReport) => void,
  kitProfile?: CassetteKitProfile,
): Promise<CassetteReading> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  // Multiple reads reduce prompt-sensitive errors. A disagreement is never
  // resolved by choosing a negative when any read observed a test-row band.
  const target = targetDiseaseKey ? DISEASES.find((d) => d.key === targetDiseaseKey) : undefined;
  const firstInstruction = target
    ? `Read the visible abbreviation text and only the result window spatially aligned with "${target.label}" or an exact alias. If the label is above the window, match its same column; if beside it, match its same row. Do not guess from disease order. Compare all visible bands, including faint or pale ones, with that window's printed control and test row markers.`
    : "First transcribe every printed disease abbreviation exactly as visible. Pair each label above or below a window by the same column; pair a label beside a window by the same row. Return printedAbbreviations and zones in the same visual order: left-to-right for side-by-side windows, top-to-bottom for stacked windows, and row by row for grids. Do not guess a disease mapping from expected kit contents. Then inspect faint test-row bands.";
  const verifierInstruction = target
    ? `Independently read the printed abbreviation and inspect only the result window spatially aligned with "${target.label}" or an exact alias. Use the same column for a label above the window, or the same row for a label beside it. Confirm the exact visible label and whether each coloured band, including faint or pale bands, aligns with its C, T, IgM, or IgG row. Do not infer the result from other windows.`
    : "Act as an independent text-and-result verifier. Re-read every printed abbreviation and pair labels above/below windows by column, or labels beside windows by row. Return the label and zone lists in the same visual order. Inspect each coloured band's vertical position, including faint or pale test-row bands. A C-only window is negative; never call the upper C band a T band.";
  const independentInstruction = target
    ? `Start a fresh reading of "${target.label}" or an exact alias. Identify its own window by column alignment when the label is above/below, or row alignment when beside it. Count every coloured band in that window at C, T, IgM, and IgG positions. Do not infer from other windows or expected disease order.`
    : "Start a fresh reading from the image. Transcribe each disease label and count coloured bands in its spatially aligned window. Labels above/below match by column; labels beside match by row. Return all zones in visual order. Do not infer results from disease order. A C-only window is negative; a visible C plus any test-row band is positive. If a test band may be faint, do not call it negative.";
  const withPixelEvidence = (instruction: string) =>
    `${instruction}${kitProfile ? ` Selected kit profile: ${kitProfile.name}. Expected printed target labels: ${kitProfile.printedLabels.join(", ")}. ${kitProfile.readingInstructions}` : ""}${pixelEvidenceInstruction(bandEvidence)}`;
  const shouldMapGeometry = Boolean(mappingObserver);
  const passes = await Promise.all([
    requestVisionPass(imageDataUrl, withPixelEvidence(firstInstruction), target, shouldMapGeometry),
    requestVisionPass(imageDataUrl, withPixelEvidence(verifierInstruction), target, shouldMapGeometry),
    requestVisionPass(imageDataUrl, withPixelEvidence(independentInstruction), target, shouldMapGeometry),
  ]);
  const finish = async (reading: CassetteReading) => {
    if (mappingObserver) {
      mappingObserver(await buildAutomaticCassetteMapping(
        imageDataUrl,
        passes,
        reading.printedAbbreviations,
        kitProfile,
      ));
    }
    return reading;
  };
  if (!targetDiseaseKey && !kitProfile) {
    const pixelReading = readHorizontalPanelFromPixelEvidence(passes, bandEvidence);
    if (pixelReading) return finish(pixelReading);
  }
  const agreedReading = consensusReading(passes, kitProfile);
  if (kitProfile) {
    const expected = [...kitProfile.diseaseKeys].sort();
    const actual = [...agreedReading.detected].sort();
    if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index]) ||
        agreedReading.windowCount !== kitProfile.physicalWindowCount) {
      throw new ReadingError("kit_mismatch");
    }
  }

  if (targetDiseaseKey) {
    if (!agreedReading.detected.includes(targetDiseaseKey)) {
      throw new ReadingError("no_test_lines");
    }
    return {
      ...agreedReading,
      controlLine: agreedReading.results[targetDiseaseKey] === "invalid" ? "invalid" : "valid",
      cassetteType: "single",
      windowCount: 1,
      abbreviationCount: 1,
      printedAbbreviations: agreedReading.printedAbbreviations.filter(
        (label) => normaliseDiseaseKey(label) === targetDiseaseKey,
      ).slice(0, 1),
      detected: [targetDiseaseKey],
      results: { [targetDiseaseKey]: agreedReading.results[targetDiseaseKey] },
    };
  }

  return finish(agreedReading);
}

async function requestVisionPass(
  imageDataUrl: string,
  instruction: string,
  target?: (typeof DISEASES)[number],
  includeMapping = false,
): Promise<any> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    temperature: 0,
    max_tokens: includeMapping ? 5000 : 1000,
    messages: [
      { role: "system", content: target ? buildTargetSystemPrompt(target) : SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: target
              ? `${instruction} Inspect the target window twice before answering. A clearly coloured faint test-row band counts as present even when lighter than C. If a possible faint line is ambiguous, report confidence below 0.55 rather than a negative result. Return exactly one zone for that selected disease. If its label or window cannot be read, report low confidence.`
              : `${instruction} Inspect the image twice before answering. Read printed abbreviations as text before interpreting bands. Pair labels above/below windows by shared column center and labels beside windows by shared row center. Return labels and zones in the same visual order. A clearly coloured faint test-row band counts as present even when lighter than C. If a possible faint line is ambiguous, report confidence below 0.55 rather than a negative result. Return one zone for every disease label, including negative and invalid zones. A recognised empty kit is accepted for display with invalid results, not rejected just for missing C. If any label or its matching result window cannot be read confidently, report low confidence.${includeMapping ? MAPPING_INSTRUCTION : ""}`,
          },
          { type: "image_url", image_url: { url: imageDataUrl, detail: "high" } },
        ],
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "";
  try {
    return JSON.parse(raw);
  } catch {
    throw new ReadingError("unreadable");
  }
}

// Called only after both responses have passed schema validation.
export function zoneEvidence(parsed: any): string {
  const zones = parsed.zones.map((zone: any) => ({
    label: normaliseDiseaseKey(zone.printedLabel) ?? zone.printedLabel.trim().toLowerCase(),
    printedText: normalisePrintedText(zone.printedLabel),
    windowId: typeof zone.windowId === "string" ? zone.windowId.trim().toLowerCase() : "",
    positions: zone.visibleLinePositions.map((v: string) => v.trim().toLowerCase()).sort(),
    controlVisible: zone.controlLineVisible,
  })).sort((a: { label: string; printedText: string }, b: { label: string; printedText: string }) =>
    a.label.localeCompare(b.label) || a.printedText.localeCompare(b.printedText),
  );
  return JSON.stringify({
    zones,
    printedAbbreviations: parsed.printedAbbreviations.map(normalisePrintedText),
  });
}

export function readingsAgree(a: CassetteReading, b: CassetteReading): boolean {
  if (a.controlLine !== b.controlLine || a.windowCount !== b.windowCount || a.cassetteType !== b.cassetteType || a.lineCount !== b.lineCount) {
    return false;
  }
  if (a.printedAbbreviations.length !== b.printedAbbreviations.length ||
      a.printedAbbreviations.some((label, index) =>
        normalisePrintedText(label) !== normalisePrintedText(b.printedAbbreviations[index]))) {
    return false;
  }

  const aKeys = [...a.detected].sort();
  const bKeys = [...b.detected].sort();
  if (aKeys.length !== bKeys.length || aKeys.some((key, index) => key !== bKeys[index])) return false;

  return aKeys.every((key) => a.results[key] === b.results[key]);
}

function rawHasTestBandForDisease(parsed: any, diseaseKey: string, expectedKit?: CassetteKitProfile): boolean {
  if (!Array.isArray(parsed?.zones)) return false;
  const expectedMarkers = expectedKit?.layout === "shared-control-dual-target" && diseaseKey === "chlamydia" ? ["chl"]
    : expectedKit?.layout === "shared-control-dual-target" && diseaseKey === "gonorrhea" ? ["gon"]
    : ["t", "igm", "igg"];
  return parsed.zones.some((zone: any) => {
    const printedKey = typeof zone?.printedLabel === "string"
      ? normaliseDiseaseKey(zone.printedLabel)
      : null;
    const claimedKey = typeof zone?.diseaseKey === "string"
      ? normaliseDiseaseKey(zone.diseaseKey)
      : null;
    if (printedKey !== diseaseKey && claimedKey !== diseaseKey) return false;
    return Array.isArray(zone?.visibleLinePositions) &&
      zone.visibleLinePositions.some((position: unknown) =>
        typeof position === "string" && expectedMarkers.includes(position.trim().toLowerCase()),
      );
  });
}

/** Require two exact reads, and never vote away a test band seen by any pass. */
export function consensusReading(rawPasses: unknown[], expectedKit?: CassetteKitProfile): CassetteReading {
  const passes = rawPasses.map((raw) => {
    try {
      return { raw, reading: normaliseReading(raw, expectedKit), error: null as ReadingError | null };
    } catch (error) {
      return {
        raw,
        reading: null,
        error: error instanceof ReadingError ? error : new ReadingError("unreadable"),
      };
    }
  });

  let agreedPair: [typeof passes[number], typeof passes[number]] | undefined;
  for (let i = 0; i < passes.length; i += 1) {
    for (let j = i + 1; j < passes.length; j += 1) {
      const a = passes[i];
      const b = passes[j];
      if (a.reading && b.reading &&
          readingsAgree(a.reading, b.reading) &&
          zoneEvidence(a.raw) === zoneEvidence(b.raw)) {
        agreedPair = [a, b];
        break;
      }
    }
    if (agreedPair) break;
  }

  if (!agreedPair) {
    const repeatedError = passes.find(({ error }) =>
      error && passes.filter((pass) => pass.error?.code === error.code).length >= 2,
    )?.error;
    throw repeatedError ?? new ReadingError("low_confidence");
  }

  const [first, second] = agreedPair;
  const reading = first.reading!;
  const inventory = JSON.stringify({
    labels: reading.printedAbbreviations.map(normalisePrintedText),
    detected: [...reading.detected].sort(),
  });
  for (const pass of passes) {
    if (pass.reading) {
      const passInventory = JSON.stringify({
        labels: pass.reading.printedAbbreviations.map(normalisePrintedText),
        detected: [...pass.reading.detected].sort(),
      });
      if (passInventory !== inventory) throw new ReadingError("low_confidence");
    }
    for (const [diseaseKey, result] of Object.entries(reading.results)) {
      if (result !== "positive" && rawHasTestBandForDisease(pass.raw, diseaseKey, expectedKit)) {
        throw new ReadingError("low_confidence");
      }
    }
  }

  return {
    ...reading,
    confidence: Math.min(first.reading!.confidence, second.reading!.confidence),
  };
}

// Fail closed for diagnosis: a missing control is displayed as invalid, never
// negative/positive. Unreadable identity, partial inventories and malformed
// responses still require a retake.
export const MIN_CONFIDENCE = 0.55;

export class ReadingError extends Error {
  constructor(public code: "not_a_cassette" | "no_test_lines" | "invalid_control" | "low_confidence" | "unreadable" | "kit_mismatch" | "missing_kit_code") {
    super(code);
    this.name = "ReadingError";
  }
}

const isResultValue = (v: unknown): v is ResultValue => v === "positive" || v === "negative" || v === "invalid";
const normalisePrintedText = (text: string): string =>
  text.trim().toLowerCase().replace(/\s+/g, " ").replace(/^[\s:;,.#]+|[\s:;,.#]+$/g, "");

export function normaliseReading(parsed: any, expectedKit?: CassetteKitProfile): CassetteReading {
  // Every top-level field must be explicitly and correctly typed.
  if (typeof parsed?.isCassette !== "boolean") throw new ReadingError("unreadable");
  if (parsed.isCassette === false) throw new ReadingError("not_a_cassette");
  if (parsed?.controlLine !== "valid" && parsed?.controlLine !== "invalid") throw new ReadingError("unreadable");
  if (typeof parsed?.confidence !== "number" || !Number.isFinite(parsed.confidence) || parsed.confidence < 0 || parsed.confidence > 1) throw new ReadingError("unreadable");
  if (parsed?.cassetteType !== "single" && parsed?.cassetteType !== "multiplex") throw new ReadingError("unreadable");
  if (!Number.isInteger(parsed?.windowCount) || parsed.windowCount < 1 || parsed.windowCount > 20) throw new ReadingError("unreadable");
  if (!Number.isInteger(parsed?.abbreviationCount) || parsed.abbreviationCount < 1 || parsed.abbreviationCount > 20) throw new ReadingError("unreadable");
  if (!Number.isInteger(parsed?.lineCount) || parsed.lineCount < 0 || parsed.lineCount > 100) throw new ReadingError("unreadable");
  if (!Array.isArray(parsed?.printedAbbreviations) || parsed.printedAbbreviations.length !== parsed.abbreviationCount) throw new ReadingError("unreadable");
  if (!parsed.printedAbbreviations.every((v: unknown) => typeof v === "string" && v.trim())) throw new ReadingError("unreadable");
  if (new Set(parsed.printedAbbreviations.map((v: string) => v.trim().toLowerCase())).size !== parsed.abbreviationCount) throw new ReadingError("unreadable");
  // Zones describe pathogen targets, while windowCount describes physical
  // windows. A shared-control cassette can therefore have two target zones
  // mapped to one physical result window.
  if (!Array.isArray(parsed?.zones) || parsed.zones.length !== parsed.abbreviationCount) throw new ReadingError("unreadable");
  if ((parsed.cassetteType === "single") !== (parsed.abbreviationCount === 1)) throw new ReadingError("unreadable");

  const confidence = Math.max(0, Math.min(1, parsed.confidence));

  const results: Record<string, ResultValue> = {};
  const detected: string[] = [];
  const zoneLabels = new Set<string>();
  const physicalWindows = new Set<string>();
  const linesByWindow = new Map<string, Set<string>>();
  let everyControlVisible = true;
  let anyInvalidZone = false;

  for (const zone of parsed.zones) {
    if (typeof zone?.printedLabel !== "string" || !zone.printedLabel.trim()) throw new ReadingError("unreadable");
    if (typeof zone?.controlLineVisible !== "boolean") throw new ReadingError("unreadable");
    if (!Array.isArray(zone?.visibleLinePositions)) throw new ReadingError("unreadable");
    if (!zone.visibleLinePositions.every((v: unknown) => typeof v === "string" && v.trim())) {
      throw new ReadingError("unreadable");
    }
    if (!isResultValue(zone?.result)) throw new ReadingError("unreadable");
    zoneLabels.add(normalisePrintedText(zone.printedLabel));
    const rawKey = typeof zone.diseaseKey === "string" ? zone.diseaseKey : zone.printedLabel;
    const key = normaliseDiseaseKey(rawKey);
    const labelKey = normaliseDiseaseKey(zone.printedLabel);
    if (labelKey && key !== labelKey) throw new ReadingError("unreadable");
    const windowId = typeof zone.windowId === "string" && zone.windowId.trim()
      ? zone.windowId.trim().toLowerCase()
      : normalisePrintedText(zone.printedLabel);
    physicalWindows.add(windowId);
    const visibleLinePositions: string[] = zone.visibleLinePositions.map((v: string) => v.trim().toLowerCase());
    if (visibleLinePositions.some((v) => !["c", "t", "igm", "igg", "chl", "gon"].includes(v)) ||
        new Set(visibleLinePositions).size !== visibleLinePositions.length) {
      throw new ReadingError("unreadable");
    }
    if ((visibleLinePositions.includes("chl") || visibleLinePositions.includes("gon")) &&
        expectedKit?.layout !== "shared-control-dual-target") throw new ReadingError("unreadable");
    if (visibleLinePositions.includes("chl") && key !== "chlamydia") throw new ReadingError("unreadable");
    if (visibleLinePositions.includes("gon") && key !== "gonorrhea") throw new ReadingError("unreadable");
    const hasControlBand = visibleLinePositions.includes("c");
    const targetMarkers = expectedKit?.layout === "shared-control-dual-target" && key === "chlamydia" ? ["chl"]
      : expectedKit?.layout === "shared-control-dual-target" && key === "gonorrhea" ? ["gon"]
      : ["t", "igm", "igg"];
    const visibleTestLines = visibleLinePositions.filter((v) => targetMarkers.includes(v));
    if (zone.controlLineVisible !== hasControlBand) throw new ReadingError("unreadable");
    everyControlVisible = everyControlVisible && hasControlBand;
    const lines = linesByWindow.get(windowId) ?? new Set<string>();
    visibleLinePositions.forEach((position) => lines.add(position));
    linesByWindow.set(windowId, lines);
    // The model sometimes overcalls a C-only HIV/syphilis window as invalid.
    // C-only is negative evidence; invalid requires a missing/unconfirmed C.
    // Keep other explicit invalid calls conservative when test bands are present.
    const modelOvercalledControlOnlyAsInvalid =
      zone.result === "invalid" && hasControlBand && visibleTestLines.length === 0;
    const zoneResult: ResultValue = !hasControlBand ||
      (zone.result === "invalid" && !modelOvercalledControlOnlyAsInvalid)
      ? "invalid"
      : visibleTestLines.length > 0 ? "positive" : "negative";
    anyInvalidZone = anyInvalidZone || zoneResult === "invalid";
    if (zoneResult !== "invalid" && zone.result !== zoneResult && !modelOvercalledControlOnlyAsInvalid) {
      throw new ReadingError("unreadable");
    }

    if (!key || !DISEASE_KEYS.includes(key)) continue;
    if (detected.includes(key)) throw new ReadingError("unreadable");
    detected.push(key);
    results[key] = zoneResult;
  }

  const printedLabelsMatchZones = parsed.printedAbbreviations.every((label: string, index: number) =>
    normalisePrintedText(label) === normalisePrintedText(parsed.zones[index]?.printedLabel ?? ""),
  );
  if (zoneLabels.size !== parsed.abbreviationCount ||
      physicalWindows.size !== parsed.windowCount ||
      !printedLabelsMatchZones) {
    throw new ReadingError("unreadable");
  }
  if (expectedKit) {
    const expectedKeys = [...expectedKit.diseaseKeys].sort();
    const actualKeys = [...detected].sort();
    const expectedLabels = [...expectedKit.printedLabels].map(normalisePrintedText).sort();
    const actualLabels = [...parsed.printedAbbreviations].map(normalisePrintedText).sort();
    if (parsed.windowCount !== expectedKit.physicalWindowCount ||
        actualKeys.length !== expectedKeys.length ||
        actualKeys.some((key, index) => key !== expectedKeys[index]) ||
        actualLabels.length !== expectedLabels.length ||
        actualLabels.some((label, index) => label !== expectedLabels[index])) {
      throw new ReadingError("kit_mismatch");
    }
    if (expectedKit.layout === "shared-control-dual-target" &&
        new Set(parsed.zones.map((zone: any) =>
          typeof zone.windowId === "string" ? zone.windowId.trim().toLowerCase() : "",
        )).size !== 1) {
      throw new ReadingError("kit_mismatch");
    }
  }
  // Derive the global control from the validated per-zone band evidence, not
  // the model's redundant top-level summary field.
  const controlLine = everyControlVisible && !anyInvalidZone ? "valid" : "invalid";
  if (detected.length === 0) throw new ReadingError("no_test_lines");
  if (confidence < MIN_CONFIDENCE) throw new ReadingError("low_confidence");

  return {
    isCassette: true,
    controlLine,
    panelName: typeof parsed?.panelName === "string" && parsed.panelName.trim() ? parsed.panelName.trim() : "Rapid test cassette",
    // Derive this from the counted labelled windows rather than trusting a
    // second model-generated classification field.
    cassetteType: parsed.abbreviationCount === 1 ? "single" : "multiplex",
    windowCount: parsed.windowCount,
    abbreviationCount: parsed.abbreviationCount,
    // Recount from the per-window positional evidence. Models commonly
    // double-count a control row in their summary lineCount field.
    lineCount: Array.from(linesByWindow.values()).reduce((count, lines) => count + lines.size, 0),
    printedAbbreviations: parsed.printedAbbreviations.map((v: string) => v.trim()),
    confidence,
    detected,
    results,
    notes: typeof parsed?.notes === "string" ? parsed.notes : undefined,
  };
}
