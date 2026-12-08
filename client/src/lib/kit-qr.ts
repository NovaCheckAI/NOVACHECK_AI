import jsQR from "jsqr";

export async function readKitCodeFromImage(dataUrl: string): Promise<string | undefined> {
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("The cassette image could not be opened."));
    image.src = dataUrl;
  });

  const scale = Math.min(1, 2048 / Math.max(image.naturalWidth, image.naturalHeight));
  const baseWidth = Math.max(1, Math.round(image.naturalWidth * scale));
  const baseHeight = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  try {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return undefined;
    for (const angle of [0, 90, 180, 270]) {
      const quarterTurn = angle === 90 || angle === 270;
      canvas.width = quarterTurn ? baseHeight : baseWidth;
      canvas.height = quarterTurn ? baseWidth : baseHeight;
      context.save();
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate((angle * Math.PI) / 180);
      context.drawImage(image, -baseWidth / 2, -baseHeight / 2, baseWidth, baseHeight);
      context.restore();
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: "attemptBoth" })?.data;
      if (code) return code;
    }
    return undefined;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
