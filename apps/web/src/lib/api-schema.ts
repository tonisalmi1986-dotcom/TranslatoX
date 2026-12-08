import { z } from "zod";
import { isLanguageCode, type LanguageCode } from "@translatox/shared";

export const translationSchema = z.object({
  text: z.string().trim().min(1, "Enter a phrase to translate.").max(1500),
  sourceLanguage: z.custom<LanguageCode>(isLanguageCode, "Choose a supported source language."),
  targetLanguage: z.custom<LanguageCode>(isLanguageCode, "Choose a supported target language."),
}).refine((value) => value.sourceLanguage !== value.targetLanguage, {
  message: "Choose two different languages.",
  path: ["targetLanguage"],
});

export const inquirySchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  topic: z.enum(["contributing", "customer-support", "moderators", "developers", "art", "languages", "product", "partnership", "other"]),
  message: z.string().trim().min(10).max(3000),
});

export type InquiryInput = z.infer<typeof inquirySchema>;
