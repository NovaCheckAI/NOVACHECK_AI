import jsQR from "jsqr";
import sharp from "sharp";

/**
 * Read the printed NovaCheck kit code from a scan image. The code selects a
 * kit profile; it is not proof that a cassette is genuine or unused.
 */
export async function decodeKitCodeFromImage(imageDataUrl: string): Promise<string | undefined> {
  const match = /^data:image\/(?:jpeg|jpg|png|webp);base64,(.+)$/i.exec(imageDataUrl);
  if (!match) return undefined;

  try {
    const input = Buffer.from(match[1], "base64");
    const orientedInput = await sharp(input).rotate().toBuffer();
    for (const angle of [0, 90, 180, 270]) {
      const { data, info } = await sharp(orientedInput)
        .rotate(angle)
        .resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const pixels = new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
      const code = jsQR(pixels, info.width, info.height, { inversionAttempts: "attemptBoth" })?.data;
      if (code) return code;
    }
    return undefined;
  } catch {
    return undefined;
  }
}
