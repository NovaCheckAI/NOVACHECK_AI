import assert from "node:assert/strict";
import { test } from "node:test";
import { cassetteCropForImage, detectColoredStrokeCandidates } from "./scan-image";

test("colored horizontal strokes are reported as candidates without interpreting test results", () => {
  const width = 220;
  const height = 120;
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let offset = 0; offset < pixels.length; offset += 4) {
    pixels[offset] = 248;
    pixels[offset + 1] = 248;
    pixels[offset + 2] = 248;
    pixels[offset + 3] = 255;
  }
  const paint = (x0: number, x1: number, y0: number, y1: number) => {
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const offset = (y * width + x) * 4;
        pixels[offset] = 180;
        pixels[offset + 1] = 32;
        pixels[offset + 2] = 55;
      }
    }
  };
  paint(24, 56, 40, 48);
  paint(105, 141, 40, 48);
  paint(105, 141, 90, 98);
  paint(3, 4, 7, 8); // isolated color noise is not a stroke

  const evidence = detectColoredStrokeCandidates(pixels, width, height);
  assert.equal(evidence.candidates.length, 3);
  assert.ok(Math.abs(evidence.candidates[0].x0 - 24 / width) < 0.01);
  assert.ok(Math.abs(evidence.candidates[0].y0 - 40 / height) < 0.01);
  assert.ok(Math.abs(evidence.candidates[2].y0 - 90 / height) < 0.01);
});

test("the detector's inner-window box expands to include the full portrait cassette", () => {
  const crop = cassetteCropForImage(
    { x: 0.27, y: 0.2, width: 0.46, height: 0.4 },
    1085,
    976,
  );

  // Approximate outer edges of the uploaded cassette photo.
  assert.ok(crop.x <= 255);
  assert.ok(crop.y <= 163);
  assert.ok(crop.x + crop.width >= 779);
  assert.ok(crop.y + crop.height >= 875);
});

test("a horizontal cassette box gets a landscape crop", () => {
  const crop = cassetteCropForImage(
    { x: 0.2, y: 0.3, width: 0.6, height: 0.25 },
    1200,
    800,
  );

  assert.ok(crop.width > crop.height);
  assert.ok(crop.x >= 0 && crop.y >= 0);
  assert.ok(crop.x + crop.width <= 1200);
  assert.ok(crop.y + crop.height <= 800);
});