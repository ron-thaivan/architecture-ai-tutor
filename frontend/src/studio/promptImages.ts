import { shrinkImageFile } from "../utils/shrinkImage";

export type PromptImage = { id: string; name: string; data: string };
export const MAX_PROMPT_IMAGES = 6;
export const MAX_IMAGE_DATA = 160000;

export async function readSketch(file: File): Promise<PromptImage> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPG, PNG, or WebP image.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Choose an image under 10 MB.");
  const data = await shrinkImageFile(file, { maxSide: 1400, qualities: [0.8, 0.65, 0.45, 0.25], maxLength: MAX_IMAGE_DATA });
  if (!data) throw new Error("This sketch is too detailed to save here. Try a smaller image.");
  return { id: crypto.randomUUID(), name: file.name.slice(0, 200), data };
}
