import { drawAsJpeg, shrinkImageFile } from "./shrinkImage";

/** Matches the backend limit for one message. */
export const MAX_CHAT_IMAGES = 4;

/** Large enough to read a drawing sheet, small enough for the backend's 5 MB limit. */
const LIMITS = { maxSide: 2000, qualities: [0.85, 0.7, 0.5], maxLength: 4_000_000 };

function required(image: string | null): string {
  if (!image) throw new Error("This image is too detailed to send.");
  return image;
}

export async function chatImageFromFile(file: Blob): Promise<string> {
  return required(await shrinkImageFile(file, LIMITS));
}

export function chatImageFromVideo(video: HTMLVideoElement): string {
  return required(drawAsJpeg(video, video.videoWidth, video.videoHeight, LIMITS));
}
