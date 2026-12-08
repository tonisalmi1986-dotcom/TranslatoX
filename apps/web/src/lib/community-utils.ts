export const COMMUNITY_LANGUAGES = [
  { code: "en", name: "English" },
  { code: "no", name: "Norwegian" },
  { code: "fi", name: "Finnish" },
] as const;

export const MAX_COMMUNITY_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_COMMUNITY_VOICE_BYTES = 5 * 1024 * 1024;
export const MAX_COMMUNITY_VOICE_SECONDS = 60;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_VOICE_TYPES = new Set(["audio/webm", "audio/ogg", "audio/mp4", "audio/aac", "audio/wav"]);

export function validateCommunityImage(file: Pick<File, "type" | "size">) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return "Choose a JPG, PNG, or WebP image.";
  }
  if (file.size <= 0 || file.size > MAX_COMMUNITY_IMAGE_BYTES) {
    return "Choose an image smaller than 5 MB.";
  }
  return null;
}

export function validateCommunityVoice(file: Pick<Blob, "type" | "size">) {
  const mediaType = file.type.split(";")[0]?.trim().toLowerCase();
  if (!mediaType || !ALLOWED_VOICE_TYPES.has(mediaType)) {
    return "This browser’s recording format is not supported. Try a browser that records WebM, Ogg, MP4, AAC, or WAV audio.";
  }
  if (file.size <= 0 || file.size > MAX_COMMUNITY_VOICE_BYTES) {
    return "Choose a non-empty voice message smaller than 5 MB.";
  }
  return null;
}
