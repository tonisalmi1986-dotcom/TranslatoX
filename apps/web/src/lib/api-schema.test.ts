import { describe, expect, it } from "vitest";
import { inquirySchema, translationSchema } from "./api-schema";

describe("API request validation", () => {
  it("accepts supported, distinct languages and rejects invalid or identical pairs", () => {
    expect(translationSchema.safeParse({
      text: "Good evening",
      sourceLanguage: "en",
      targetLanguage: "fi",
    }).success).toBe(true);

    expect(translationSchema.safeParse({
      text: "Good evening",
      sourceLanguage: "sv",
      targetLanguage: "fi",
    }).success).toBe(false);
    expect(translationSchema.safeParse({
      text: "Hello",
      sourceLanguage: "en",
      targetLanguage: "en",
    }).success).toBe(false);
  });

  it("requires a real reply address and a usable inquiry message", () => {
    expect(inquirySchema.safeParse({
      name: "Mina",
      email: "mina@example.org",
      topic: "contributing",
      message: "I would love to help with Finnish translations.",
    }).success).toBe(true);
    expect(inquirySchema.safeParse({
      name: "Mina",
      email: "not-an-email",
      topic: "other",
      message: "Hi",
    }).success).toBe(false);
  });

  it("accepts each advertised contributor role as an inquiry topic", () => {
    for (const topic of ["customer-support", "moderators", "developers", "art", "languages"]) {
      expect(inquirySchema.safeParse({
        name: "Mina",
        email: "mina@example.org",
        topic,
        message: "I would like to ask about this contributor role.",
      }).success).toBe(true);
    }
  });
});
