import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import express from "express";
import { createHash } from "node:crypto";
import { analyseLineEvidence, evidenceInputSchema } from "./line-evidence";
import { registerLineEvidenceRoutes } from "./line-evidence-routes";
import type { EvidenceInput } from "../shared/line-evidence";

type Fixture = "band" | "blank" | "spot" | "gradient" | "clipped";
async function fixture(kind: Fixture, vertical = false): Promise<EvidenceInput> {
  const width = 320, height = 240;
  const pixels = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const at = (y * width + x) * 3;
    let rgb = [232, 232, 232];
    if (kind === "clipped") rgb = [255, 255, 255];
    if (kind === "gradient") rgb = [190 + y / 6, 190 + y / 6, 190 + y / 6];
    if (kind === "band" && Math.abs((vertical ? x - width / 2 : y - height / 2)) <= 6) rgb = [217, 205, 215];
    if (kind === "spot" && Math.abs(y - height / 2) <= 5 && x > width * 0.15 && x < width * 0.28) rgb = [80, 40, 80];
    for (let c = 0; c < 3; c++) pixels[at + c] = rgb[c];
  }
  const image = await sharp(pixels, { raw: { width, height, channels: 3 } }).png().toBuffer();
  return { image: `data:image/png;base64,${image.toString("base64")}`, region: { x: 0, y: 0, width: 1, height: 1 }, orientation: vertical ? "vertical" : "horizontal", channel: "darkness" };
}

test("a faint synthetic band has spatial and perturbation support, not a diagnosis", async () => {
  const r = await analyseLineEvidence(await fixture("band"));
  assert.equal(r.status, "stable-signal");
  assert.equal(r.spatialSupport, 5);
  assert.equal(r.stabilityCount, 9);
  assert.equal(r.perturbations.length, 9);
  assert.equal(r.purpose, "developmental-measurement-only");
  assert.ok(r.contrast > 3 && r.contrast < 40);
  assert.ok(!("results" in r) && !("medications" in r));
});
test("a blank window is not called a negative assay", async () => {
  const r = await analyseLineEvidence(await fixture("blank"));
  assert.equal(r.status, "no-localised-signal");
  assert.match(r.explanation, /NOT a negative/);
});
test("a local dark spot lacks across-band support", async () => {
  const r = await analyseLineEvidence(await fixture("spot"));
  assert.notEqual(r.status, "stable-signal");
  assert.ok(r.spatialSupport < 4);
});
test("smooth illumination gradient does not qualify as a band", async () => {
  assert.equal((await analyseLineEvidence(await fixture("gradient"))).status, "no-localised-signal");
});
test("severely clipped window is capture-limited", async () => {
  const r = await analyseLineEvidence(await fixture("clipped"));
  assert.equal(r.status, "capture-limited");
  assert.ok(r.flags.some(s => /clipping/.test(s)));
});
test("vertical orientation is explicitly supported", async () => {
  assert.equal((await analyseLineEvidence(await fixture("band", true))).status, "stable-signal");
});
test("magenta channel measures the same synthetic chromatic band", async () => {
  const input = await fixture("band"); input.channel = "magenta";
  const r = await analyseLineEvidence(input);
  assert.equal(r.status, "stable-signal");
  assert.ok(r.contrast > 0);
});
test("same bytes and settings produce identical reports", async () => {
  const input = await fixture("band");
  assert.deepEqual(await analyseLineEvidence(input), await analyseLineEvidence(input));
});
test("changed settings change input and report fingerprints", async () => {
  const input = await fixture("band");
  const a = await analyseLineEvidence(input);
  const b = await analyseLineEvidence({ ...input, channel: "magenta" });
  assert.equal(a.imageHash, b.imageHash);
  assert.notEqual(a.inputHash, b.inputHash);
  assert.notEqual(a.reportHash, b.reportHash);
});
test("report fingerprint is recomputable, not a provenance signature", async () => {
  const { reportHash, ...rest } = await analyseLineEvidence(await fixture("band"));
  assert.equal(reportHash, createHash("sha256").update(JSON.stringify(rest)).digest("hex"));
});
test("bounds and nonfinite input fail closed", async () => {
  const input = await fixture("blank");
  for (const region of [
    { x: 0.9, y: 0, width: 0.5, height: 1 },
    { x: NaN, y: 0, width: 1, height: 1 },
    { x: 0, y: 0, width: 0, height: 1 },
  ]) assert.equal(evidenceInputSchema.safeParse({ ...input, region }).success, false);
});
test("unexpected fields and SVG input are rejected", async () => {
  const input = await fixture("band");
  assert.equal(evidenceInputSchema.safeParse({ ...input, disease: "hiv" }).success, false);
  assert.equal(evidenceInputSchema.safeParse({ ...input, image: "data:image/svg+xml;base64,PHN2Zz4=" }).success, false);
});
test("tiny window and corrupt bytes reject rather than returning an empty report", async () => {
  const input = await fixture("blank");
  await assert.rejects(analyseLineEvidence({ ...input, region: { x: 0, y: 0, width: 0.03, height: 0.03 } }));
  await assert.rejects(analyseLineEvidence({ ...input, image: "data:image/png;base64,YmFk" }));
});
test("decompression dimensions are bounded", async () => {
  const bytes = await sharp({ create: { width: 3000, height: 3000, channels: 3, background: "#eee" } }).png().toBuffer();
  await assert.rejects(analyseLineEvidence({ ...(await fixture("blank")), image: `data:image/png;base64,${bytes.toString("base64")}` }));
});
test("measurement endpoint returns a real report, rejects bad input and rate-limits", async () => {
  const app = express(); app.use(express.json({ limit: "5mb" })); registerLineEvidenceRoutes(app);
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>(resolve => server.once("listening", resolve));
  try {
    const address = server.address(); assert.ok(address && typeof address !== "string");
    const endpoint = `http://127.0.0.1:${address.port}/api/development/line-evidence`;
    const post = (body: unknown) => fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    assert.equal((await post({ image: "invalid" })).status, 400);
    const input = await fixture("band");
    const first = await post(input);
    assert.equal(first.status, 200);
    assert.equal(first.headers.get("cache-control"), "no-store");
    const report = await first.json() as { status: string };
    assert.equal(report.status, "stable-signal");
    for (let i = 0; i < 7; i++) assert.equal((await post(input)).status, 200);
    const limited = await post(input);
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get("retry-after"), "60");
  } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
});
