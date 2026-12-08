import { describe, expect, it } from "vitest";
import { getLanguage, isLanguageCode, LANGUAGES } from "./index";

describe("supported languages", () => {
  it("offers only English, Norwegian, and Finnish", () => {
    expect(LANGUAGES.map(({ code }) => code)).toEqual(["en", "no", "fi"]);
    expect(getLanguage("fi")?.nativeName).toBe("Suomi");
  });

  it("rejects unsupported language codes", () => {
    expect(isLanguageCode("no")).toBe(true);
    expect(isLanguageCode("sv")).toBe(false);
  });
});
