import assert from "node:assert/strict";
import { test } from "node:test";
import { detectScanBox, framesAreStable } from "./scan-box";

function image(
  width: number,
  height: number,
  fill: number,
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = fill;
    data[i * 4 + 1] = fill;
    data[i * 4 + 2] = fill;
    data[i * 4 + 3] = 255;
  }
  return data;
}

function cassette(shiftX = 0, shiftY = 0) {
  const width = 160;
  const height = 120;
  const data = image(width, height, 42);
  const set = (x: number, y: number, value: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const offset = (y * width + x) * 4;
    data[offset] = value;
    data[offset + 1] = value;
    data[offset + 2] = value;
  };
  for (let y = 34 + shiftY; y < 86 + shiftY; y += 1) {
    for (let x = 22 + shiftX; x < 138 + shiftX; x += 1) {
      set(x, y, 218);
    }
  }
  // A dark rim and two pieces of printed/interior detail.
  for (let x = 22 + shiftX; x < 138 + shiftX; x += 1) {
    set(x, 34 + shiftY, 125);
    set(x, 85 + shiftY, 125);
  }
  for (let y = 34 + shiftY; y < 86 + shiftY; y += 1) {
    set(22 + shiftX, y, 125);
    set(137 + shiftX, y, 125);
  }
  for (let y = 47 + shiftY; y < 73 + shiftY; y += 1) {
    for (let x = 59 + shiftX; x < 101 + shiftX; x += 1) {
      set(x, y, 190);
    }
  }
  for (let y = 58 + shiftY; y < 62 + shiftY; y += 1) {
    for (let x = 108 + shiftX; x < 126 + shiftX; x += 1) {
      set(x, y, 72);
    }
  }
  return { data, width, height };
}

function portraitMultiplexCassette() {
  const width = 180;
  const height = 320;
  const data = image(width, height, 38);
  const set = (x: number, y: number, value: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const offset = (y * width + x) * 4;
    data[offset] = value;
    data[offset + 1] = value;
    data[offset + 2] = value;
  };
  // 100 x 128: a centered 0.78 width/height multiplex cassette.
  for (let y = 96; y < 224; y += 1) {
    for (let x = 40; x < 140; x += 1) {
      set(x, y, 220);
    }
  }
  for (let x = 40; x < 140; x += 1) {
    set(x, 96, 118);
    set(x, 223, 118);
  }
  for (let y = 96; y < 224; y += 1) {
    set(40, y, 118);
    set(139, y, 118);
  }
  // Several dark windows/marks, rather than one model-specific arrangement.
  for (let y = 126; y < 158; y += 1) {
    for (let x = 67; x < 113; x += 1) {
      set(x, y, 188);
    }
  }
  for (let y = 174; y < 182; y += 1) {
    for (let x = 57; x < 123; x += 1) {
      set(x, y, 72);
    }
  }
  for (let y = 187; y < 201; y += 1) {
    for (let x = 76; x < 105; x += 1) {
      set(x, y, 94);
    }
  }
  return { data, width, height };
}

test("detects a centered light cassette with interior detail", () => {
  const result = detectScanBox(cassette());
  assert.equal(result.found, true, result.reason);
  assert.ok(result.signature instanceof Float32Array);
  assert.ok(result.signature.length > 0);
  assert.ok(result.bounds);
  assert.ok(result.bounds.x >= 0 && result.bounds.y >= 0);
  assert.ok(result.bounds.width > 0 && result.bounds.height > 0);
  assert.ok(result.bounds.x + result.bounds.width <= 1);
  assert.ok(result.bounds.y + result.bounds.height <= 1);
});

test("detects a centered portrait multiplex cassette", () => {
  const result = detectScanBox(portraitMultiplexCassette());
  assert.equal(result.found, true, result.reason);
});

test("rejects blank and dark scenes", () => {
  const blank = image(160, 120, 235);
  const dark = image(160, 120, 20);
  assert.equal(detectScanBox({ data: blank, width: 160, height: 120 }).found, false);
  assert.equal(detectScanBox({ data: dark, width: 160, height: 120 }).found, false);
});

test("rejects a light scene without a rectangle", () => {
  const data = image(160, 120, 215);
  // Gentle variation is not a cassette boundary or interior detail.
  for (let y = 0; y < 120; y += 1) {
    for (let x = 0; x < 160; x += 1) {
      const value = 205 + ((x + y) % 5);
      const offset = (y * 160 + x) * 4;
      data[offset] = value;
      data[offset + 1] = value;
      data[offset + 2] = value;
    }
  }
  assert.equal(detectScanBox({ data, width: 160, height: 120 }).found, false);
});

test("treats identical frames as stable and moving frames as unstable", () => {
  const first = detectScanBox(cassette()).signature;
  const same = detectScanBox(cassette()).signature;
  const moved = detectScanBox(cassette(22, 0)).signature;
  assert.equal(framesAreStable(first, same), true);
  assert.equal(framesAreStable(first, moved), false);
});