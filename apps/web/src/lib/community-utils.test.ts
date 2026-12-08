import { describe, expect, it } from "vitest";
import { validateCommunityImage, validateCommunityVoice } from "./community-utils";

describe("validateCommunityImage", () => {
  it("accepts supported image types within the size limit", () => {
    expect(validateCommunityImage({ type: "image/webp", size: 1024 })).toBeNull();
  });

  describe("validateCommunityVoice", () => {
    it("accepts supported browser audio formats with codec parameters", () => {
      expect(validateCommunityVoice({ type: "audio/webm;codecs=opus", size: 1024 })).toBeNull();
    });

    it("rejects unsupported, empty, and oversized audio", () => {
      expect(validateCommunityVoice({ type: "audio/mpeg", size: 1024 })).toMatch(/recording format is not supported/);
      expect(validateCommunityVoice({ type: "audio/webm", size: 0 })).toMatch(/non-empty/);
      expect(validateCommunityVoice({ type: "audio/mp4", size: 5 * 1024 * 1024 + 1 })).toMatch(/smaller than 5 MB/);
    });
  });

  it("rejects non-image formats and unsupported image formats", () => {
    expect(validateCommunityImage({ type: "application/pdf", size: 1024 })).toMatch(/JPG, PNG, or WebP/);
    expect(validateCommunityImage({ type: "image/gif", size: 1024 })).toMatch(/JPG, PNG, or WebP/);
  });

  it("rejects empty and oversized files", () => {
    expect(validateCommunityImage({ type: "image/png", size: 0 })).toMatch(/smaller than 5 MB/);
    expect(validateCommunityImage({ type: "image/jpeg", size: 5 * 1024 * 1024 + 1 })).toMatch(/smaller than 5 MB/);
  });
});
