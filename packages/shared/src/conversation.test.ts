import { describe, expect, it } from "vitest";
import { formatConversationTranscript, type ConversationTranscriptTurn } from "./conversation";

describe("formatConversationTranscript", () => {
  const languageName = (code: string) => ({ en: "English", no: "Norwegian" })[code as "en" | "no"] ?? code;

  it("includes original and translated text with manual speaker labels", () => {
    const turns: ConversationTranscriptTurn[] = [{
      id: "1",
      speaker: "Mika",
      sourceLanguage: "en",
      targetLanguage: "no",
      original: "Hello",
      translation: "Hei",
    }];
    expect(formatConversationTranscript(turns, languageName)).toBe("Mika · English\nHello\nNorwegian: Hei");
  });

  it("keeps unsupported speech original-only and formats an empty transcript", () => {
    const turns: ConversationTranscriptTurn[] = [{
      id: "2",
      speaker: "Speaker 2",
      sourceLanguage: "other",
      original: "Unrecognized language",
    }];
    expect(formatConversationTranscript(turns, languageName)).toBe("Speaker 2 · Unsupported / original only\nUnrecognized language");
    expect(formatConversationTranscript([], languageName)).toBe("");
  });
});
