import { test } from "node:test";
import assert from "node:assert/strict";
import QRCode from "qrcode";
import sharp from "sharp";
import { getCassetteKitProfileByCode } from "@shared/cassette-kits";
import { decodeKitCodeFromImage } from "./kit-qr";

test("printed profile QR codes decode and resolve to the matching kit", async () => {
  const codes = ["NVC-KIT-V1-001", "NVC-KIT-V1-002", "NVC-KIT-V1-003"];
  for (const code of codes) {
    const dataUrl = await QRCode.toDataURL(code, { width: 640, margin: 4 });
    const decoded = await decodeKitCodeFromImage(dataUrl);
    assert.equal(decoded, code);
    assert.ok(getCassetteKitProfileByCode(decoded)?.kitCode === code);
  }
});

test("rotated kit QR codes decode without manually rotating the scan", async () => {
  const image = await QRCode.toBuffer("NVC-KIT-V1-001", { width: 640, margin: 4 });
  const rotated = await sharp(image).rotate(180).png().toBuffer();
  const decoded = await decodeKitCodeFromImage(`data:image/png;base64,${rotated.toString("base64")}`);
  assert.equal(decoded, "NVC-KIT-V1-001");
});

test("an image without a QR code does not resolve a kit profile", async () => {
  const image = await sharp({
    create: { width: 640, height: 480, channels: 3, background: "#ffffff" },
  }).png().toBuffer();
  const decoded = await decodeKitCodeFromImage(`data:image/png;base64,${image.toString("base64")}`);
  assert.equal(decoded, undefined);
});
