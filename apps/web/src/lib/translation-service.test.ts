import { describe, expect, it, vi } from "vitest";
import { ServiceConfigurationError, translatePhrase } from "./translation-service";

describe("translatePhrase", () => {
  it("fails clearly when the server key is missing", async () => {
    await expect(
      translatePhrase({ text: "Good morning", sourceLanguage: "en", targetLanguage: "no" }, {}),
    ).rejects.toMatchObject({
      name: "ServiceConfigurationError",
      missing: ["OPENAI_API_KEY"],
    } satisfies Partial<ServiceConfigurationError>);
  });

  it("sends translation text to the provider and returns its translation", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: "God morgen" } }] }), { status: 200 }),
    );

    await expect(
      translatePhrase(
        { text: "Good morning", sourceLanguage: "en", targetLanguage: "no" },
        { OPENAI_API_KEY: "test-key", OPENAI_MODEL: "test-model" },
        fetcher,
      ),
    ).resolves.toEqual({
      translation: "God morgen",
      sourceLanguage: "en",
      targetLanguage: "no",
    });

    const [, options] = fetcher.mock.calls[0];
    expect(options?.headers).toMatchObject({ Authorization: "Bearer test-key" });
    expect(JSON.parse(String(options?.body)).model).toBe("test-model");
  });
});
