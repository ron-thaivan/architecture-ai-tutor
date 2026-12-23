type Limits = { maxSide: number; qualities: number[]; maxLength: number };

/** Draws a picture as a JPEG within the limits, or returns null when no quality is small enough. */
export function drawAsJpeg(source: CanvasImageSource, width: number, height: number, { maxSide, qualities, maxLength }: Limits): string | null {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image processing is unavailable in this browser.");
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  for (const quality of qualities) {
    const data = canvas.toDataURL("image/jpeg", quality);
    if (data.length <= maxLength) return data;
  }
  return null;
}

export async function shrinkImageFile(file: Blob, limits: Limits): Promise<string | null> {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error("This image could not be opened."); });
  try {
    return drawAsJpeg(bitmap, bitmap.width, bitmap.height, limits);
  } finally { bitmap.close(); }
}
