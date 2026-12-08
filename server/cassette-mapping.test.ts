import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { agreeMappingObservations, buildAutomaticCassetteMapping, validateMappingObservation } from "./cassette-mapping";
import { homography, project, UNIT_QUAD, validQuad } from "./cassette-mapping-geometry";
import { consensusReading } from "./cassette-vision";
import type { ImageQuad } from "../shared/cassette-mapping";
import { getCassetteKitProfile } from "../shared/cassette-kits";

const rectangle = (x: number, y: number, w: number, h: number): ImageQuad =>
  [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
function observation() {
  return {
    cassetteCount: 1, cassetteCorners: rectangle(.1, .1, .8, .8),
    windows: [{
      printedLabel: "HIV", labelQuad: rectangle(.4, .15, .2, .08),
      windowQuad: rectangle(.4, .3, .2, .55), stripQuad: rectangle(.44, .34, .12, .47),
      flowAxis: "y",
      markers: [{ text: "C", point: { x: .35, y: .34 + .47 * .25 } }, { text: "T", point: { x: .35, y: .34 + .47 * .7 } }],
    }],
  };
}
function sharedControlObservation() {
  const windowQuad = rectangle(.4, .3, .2, .55);
  const stripQuad = rectangle(.44, .34, .12, .47);
  const c = { text: "C" as const, point: { x: .35, y: .34 + .47 * .25 } };
  return {
    cassetteCount: 1, cassetteCorners: rectangle(.1, .1, .8, .8),
    windows: [
      {
        windowId: "shared-chl-gon", printedLabel: "CHL", labelQuad: rectangle(.2, .43, .1, .05),
        windowQuad, stripQuad, flowAxis: "y" as const,
        markers: [c, { text: "CHL" as const, point: { x: .35, y: .34 + .47 * .5 } }],
      },
      {
        windowId: "shared-chl-gon", printedLabel: "GON", labelQuad: rectangle(.2, .57, .1, .05),
        windowQuad, stripQuad, flowAxis: "y" as const,
        markers: [{ text: "C" as const, point: { ...c.point } }, { text: "GON" as const, point: { x: .35, y: .34 + .47 * .75 } }],
      },
    ],
  };
}
const passes = (map = observation()) => [{ spatialMap: structuredClone(map) }, { spatialMap: structuredClone(map) }, { spatialMap: null }];
async function imageWithKnownPositions(fractions = [.25, .7]) {
  const width = 600, height = 800;
  const pixels = Buffer.alloc(width * height * 3, 232);
  for (const fraction of fractions) {
    const row = Math.round((.34 + .47 * fraction) * (height - 1));
    for (let y = row - 5; y <= row + 5; y++) for (let x = Math.ceil(.44 * width); x < Math.floor(.56 * width); x++) {
      const at = (y * width + x) * 3;
      pixels[at] = 217; pixels[at + 1] = 205; pixels[at + 2] = 215;
    }
  }
  const bytes = await sharp(pixels, { raw: { width, height, channels: 3 } }).png().toBuffer();
  return { bytes, image: `data:image/png;base64,${bytes.toString("base64")}` };
}

test("projective geometry rectifies a perspective quad and preserves corner identity", () => {
  const tilted: ImageQuad = [{ x: .18, y: .1 }, { x: .85, y: .2 }, { x: .9, y: .85 }, { x: .05, y: .9 }];
  const h = homography(tilted, UNIT_QUAD);
  for (let i = 0; i < 4; i++) {
    const p = project(h, tilted[i]);
    assert.ok(Math.abs(p.x - UNIT_QUAD[i].x) < 1e-8 && Math.abs(p.y - UNIT_QUAD[i].y) < 1e-8);
  }
});
test("crossed, collapsed and singular quadrilaterals reject", () => {
  assert.equal(validQuad([UNIT_QUAD[0], UNIT_QUAD[2], UNIT_QUAD[1], UNIT_QUAD[3]]), false);
  assert.throws(() => homography(rectangle(.2, .2, 0, .5), UNIT_QUAD));
});
test("complete text/border/strip/marker geometry is accepted", () => {
  assert.equal(validateMappingObservation(observation(), ["HIV"]).windows[0].printedLabel, "HIV");
});
test("two consistent maps are required; absent optional third does not fabricate geometry", () => {
  assert.equal(agreeMappingObservations(passes(), ["HIV"]).windows.length, 1);
  assert.throws(() => agreeMappingObservations([{ spatialMap: observation() }, {}, {}], ["HIV"]));
});
test("conflicting or malformed third map cannot be voted away", () => {
  const different = observation();
  different.cassetteCorners[0].x += .04;
  assert.throws(() => agreeMappingObservations([...passes().slice(0, 2), { spatialMap: different }], ["HIV"]));
  assert.throws(() => agreeMappingObservations([...passes().slice(0, 2), { spatialMap: { cassetteCount: 1 } }], ["HIV"]));
});
test("OCR inventory must exactly match the successful reading", () => {
  assert.throws(() => validateMappingObservation(observation(), ["Syphilis"]));
  assert.throws(() => validateMappingObservation(observation(), ["HIV", "Syphilis"]));
});
test("multiple cassettes and coordinates outside the photo reject", () => {
  assert.throws(() => validateMappingObservation({ ...observation(), cassetteCount: 2 }, ["HIV"]));
  const wrong = observation(); wrong.cassetteCorners[0].x = -0.1;
  assert.throws(() => validateMappingObservation(wrong, ["HIV"]));
});
test("a strip outside its window or label outside the kit rejects", () => {
  const outside = observation(); outside.windows[0].stripQuad = rectangle(.1, .1, .1, .4);
  assert.throws(() => validateMappingObservation(outside, ["HIV"]));
  const label = observation(); label.windows[0].labelQuad = rectangle(.01, .01, .05, .05);
  assert.throws(() => validateMappingObservation(label, ["HIV"]));
});
test("missing, duplicated and mutually inconsistent printed marker identities reject", () => {
  const missing = observation(); missing.windows[0].markers[0].text = "T";
  assert.throws(() => validateMappingObservation(missing, ["HIV"]));
  const mixed = observation(); mixed.windows[0].markers.push({ text: "IgM", point: { x: .35, y: .75 } });
  assert.throws(() => validateMappingObservation(mixed, ["HIV"]));
});
test("printed C/T positions cannot be replaced by actual band coordinates", () => {
  const wrong = observation(); wrong.windows[0].markers[0].point.x = .5;
  assert.throws(() => validateMappingObservation(wrong, ["HIV"]));
});
test("overlapping C/T positions reject", () => {
  const wrong = observation(); wrong.windows[0].markers[1].point.y = wrong.windows[0].markers[0].point.y + .01;
  assert.throws(() => validateMappingObservation(wrong, ["HIV"]));
});
test("duplicated OCR labels and duplicated window geometry reject", () => {
  const wrong = observation(); wrong.windows.push(structuredClone(wrong.windows[0]));
  assert.throws(() => validateMappingObservation(wrong, ["HIV", "HIV"]));
  wrong.windows[1].printedLabel = "Syphilis";
  assert.throws(() => validateMappingObservation(wrong, ["HIV", "Syphilis"]));
});
test("swapped text-to-window associations reject", () => {
  const wrong = observation();
  const second = structuredClone(wrong.windows[0]);
  second.printedLabel = "Syphilis";
  for (const key of ["labelQuad", "windowQuad", "stripQuad"] as const) {
    second[key] = second[key].map(p => ({ x: p.x + .25, y: p.y })) as ImageQuad;
  }
  second.markers = second.markers.map(m => ({ ...m, point: { x: m.point.x + .25, y: m.point.y } }));
  wrong.windows.push(second);
  [wrong.windows[0].labelQuad, wrong.windows[1].labelQuad] = [wrong.windows[1].labelQuad, wrong.windows[0].labelQuad];
  assert.throws(() => validateMappingObservation(wrong, ["HIV", "Syphilis"]));
});
test("automatic mapping rectifies real synthetic pixels and maps named C/T regions without manual input", async () => {
  const { image } = await imageWithKnownPositions();
  const result = await buildAutomaticCassetteMapping(image, passes(), ["HIV"]);
  assert.equal(result.status, "mapped");
  assert.equal(result.windows[0].diseaseKey, "hiv");
  assert.ok(Math.abs(result.windows[0].markers[0].stripFraction - .25) < 1e-6);
  assert.ok(Math.abs(result.windows[0].markers[1].stripFraction - .7) < 1e-6);
  assert.ok(result.windows[0].markers.every(m => m.measurement !== null));
  assert.equal(result.calibration.geometry, "image-derived");
  assert.equal(result.calibration.optical, "not-calibrated");
  assert.ok(!("results" in result) && !("medications" in result));
  assert.ok(result.margins && Math.abs(result.margins.left - .1) < 1e-6);
});
test("shared-control CHL/GON maps one physical window with separate target and C evidence", async () => {
  assert.doesNotThrow(() => validateMappingObservation(sharedControlObservation(), ["CHL", "GON"], true));
  const mismatchedControl = sharedControlObservation();
  mismatchedControl.windows[1].markers[0].point.y += 0.03;
  assert.throws(() => validateMappingObservation(mismatchedControl, ["CHL", "GON"], true));
  const { image } = await imageWithKnownPositions([.25, .5, .75]);
  const rawPasses = passes(sharedControlObservation()).map(pass => ({
    ...pass,
    zones: [
      { printedLabel: "CHL", controlLineVisible: true, visibleLinePositions: ["C", "CHL"] },
      { printedLabel: "GON", controlLineVisible: true, visibleLinePositions: ["C", "GON"] },
    ],
  }));
  const profile = getCassetteKitProfile("urethral-chlamydia-gonorrhea");
  assert.ok(profile);
  const result = await buildAutomaticCassetteMapping(image, rawPasses, ["CHL", "GON"], profile);
  assert.equal(result.status, "mapped");
  assert.equal(result.windows.length, 2);
  assert.equal(new Set(result.windows.map(window => window.windowId)).size, 1);
  const chl = result.windows.find(window => window.printedLabel === "CHL")!;
  const gon = result.windows.find(window => window.printedLabel === "GON")!;
  assert.equal(chl.diseaseKey, "chlamydia");
  assert.equal(gon.diseaseKey, "gonorrhea");
  assert.deepEqual(chl.markers.map(marker => marker.text), ["C", "CHL"]);
  assert.deepEqual(gon.markers.map(marker => marker.text), ["C", "GON"]);
  assert.ok(chl.markers.every(marker => marker.measurement !== null));
  assert.ok(gon.markers.every(marker => marker.measurement !== null));
  assert.equal(chl.markers.find(marker => marker.text === "C")?.bandObservation, "seen");
  assert.equal(gon.markers.find(marker => marker.text === "C")?.bandObservation, "seen");
  assert.equal(result.calibration.optical, "not-calibrated");
  assert.ok(!("results" in result));
});
test("90-degree rotated image and rotated coordinates retain marker and disease identity", async () => {
  const { bytes } = await imageWithKnownPositions();
  const rotated = await sharp(bytes).rotate(90).png().toBuffer();
  const map = observation();
  const rotate = (p: { x: number; y: number }) => ({ x: 1 - p.y, y: p.x });
  map.cassetteCorners = map.cassetteCorners.map(rotate) as ImageQuad;
  for (const w of map.windows) {
    for (const key of ["labelQuad", "windowQuad", "stripQuad"] as const) w[key] = w[key].map(rotate) as ImageQuad;
    w.markers = w.markers.map(m => ({ ...m, point: rotate(m.point) }));
  }
  const result = await buildAutomaticCassetteMapping(`data:image/png;base64,${rotated.toString("base64")}`, passes(map), ["HIV"]);
  assert.equal(result.status, "mapped");
  assert.equal(result.imageSize?.width, 800);
  assert.ok(Math.abs(result.windows[0].markers[0].stripFraction - .25) < 1e-6);
});
test("unrecognised printed identity stays unmapped rather than substring-matching an STI", async () => {
  const { image } = await imageWithKnownPositions();
  const map = observation(); map.windows[0].printedLabel = "HIV2XYZ";
  const result = await buildAutomaticCassetteMapping(image, passes(map), ["HIV2XYZ"]);
  assert.equal(result.status, "mapped");
  assert.equal(result.windows[0].diseaseKey, null);
});
test("corrupt image or absent OCR fails closed without producing infection outcomes", async () => {
  const a = await buildAutomaticCassetteMapping("data:image/png;base64,YmFk", passes(), ["HIV"]);
  const b = await buildAutomaticCassetteMapping("ignored", [{}, {}, {}], ["HIV"]);
  assert.equal(a.status, "unavailable"); assert.equal(b.status, "unavailable");
  assert.deepEqual(a.windows, []);
});
test("report fingerprint is deterministic and reproducible", async () => {
  const { image } = await imageWithKnownPositions();
  const first = await buildAutomaticCassetteMapping(image, passes(), ["HIV"]);
  const second = await buildAutomaticCassetteMapping(image, passes(), ["HIV"]);
  assert.deepEqual(first, second);
  const { reportHash, ...rest } = first;
  assert.equal(reportHash, createHash("sha256").update(JSON.stringify(rest)).digest("hex"));
});
test("C and T retain separate locations and evidence for all four band combinations", async () => {
  for (const visible of [[], ["C"], ["T"], ["C", "T"]]) {
    const { image } = await imageWithKnownPositions(visible.map(p => p === "C" ? .25 : .7));
    const input = passes().map(p => ({ ...p, zones: [{
      printedLabel: "HIV", controlLineVisible: visible.includes("C"), visibleLinePositions: visible,
    }] }));
    const result = await buildAutomaticCassetteMapping(image, input, ["HIV"]);
    assert.equal(result.status, "mapped");
    const c = result.windows[0].markers.find(m => m.text === "C")!;
    const t = result.windows[0].markers.find(m => m.text === "T")!;
    assert.equal(c.role, "control"); assert.equal(t.role, "test");
    assert.equal(c.bandObservation, visible.includes("C") ? "seen" : "not-seen");
    assert.equal(t.bandObservation, visible.includes("T") ? "seen" : "not-seen");
    assert.ok(Math.abs(c.stripFraction - .25) < 1e-6);
    assert.ok(Math.abs(t.stripFraction - .7) < 1e-6);
    assert.ok(c.measurementRegion.y + c.measurementRegion.height < t.measurementRegion.y);
    if (!visible.includes("C")) assert.equal(c.measurement?.status, "no-localised-signal");
    if (!visible.includes("T")) assert.equal(t.measurement?.status, "no-localised-signal");
    if (visible.includes("T")) assert.equal(t.measurement?.status, "stable-signal");
  }
});
test("nearby C/T measurement regions are disjoint even when the previous fixed regions would overlap", async () => {
  const map = observation();
  map.windows[0].markers[1].point.y = .34 + .47 * .38;
  const { image } = await imageWithKnownPositions([.38]);
  const result = await buildAutomaticCassetteMapping(image, passes(map), ["HIV"]);
  assert.equal(result.status, "mapped");
  const [c, t] = result.windows[0].markers;
  assert.ok(c.measurementRegion.y + c.measurementRegion.height < t.measurementRegion.y);
  assert.equal(c.measurement?.status, "no-localised-signal");
  assert.equal(t.measurement?.status, "stable-signal");
});
test("disagreeing or malformed visible-band observations stay uncertain without moving printed positions", async () => {
  const { image } = await imageWithKnownPositions([.7]);
  for (const last of [
    { printedLabel: "HIV", controlLineVisible: true, visibleLinePositions: ["C", "T"] },
    { printedLabel: "HIV", controlLineVisible: true, visibleLinePositions: ["T"] },
  ]) {
    const input = passes().map((p, i) => ({ ...p, zones: [i === 2 ? last :
      { printedLabel: "HIV", controlLineVisible: false, visibleLinePositions: ["T"] }] }));
    const result = await buildAutomaticCassetteMapping(image, input, ["HIV"]);
    assert.equal(result.status, "mapped");
    assert.equal(result.windows[0].markers[0].bandObservation, "uncertain");
    assert.ok(Math.abs(result.windows[0].markers[0].stripFraction - .25) < 1e-6);
  }
});
test("additional mapping evidence cannot enter the clinical consensus reading or proof payload", () => {
  const raw = {
    isCassette: true, controlLine: "valid", confidence: .95, panelName: "HIV", cassetteType: "single",
    windowCount: 1, abbreviationCount: 1, lineCount: 1, printedAbbreviations: ["HIV"],
    zones: [{ printedLabel: "HIV", diseaseKey: "hiv", controlLineVisible: true, visibleLinePositions: ["C"], result: "negative" }],
  };
  const baseline = consensusReading([raw, raw, raw]);
  const extra = { ...raw, spatialMap: observation() };
  assert.deepEqual(consensusReading([extra, extra, extra]), baseline);
  assert.ok(!("spatialMap" in baseline));
});
