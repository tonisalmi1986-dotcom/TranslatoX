import { describe, expect, it, vi } from "vitest";
import { deliverInquiry } from "./inquiry-service";
import { ServiceConfigurationError } from "./translation-service";

const inquiry = {
  name: "A. Example",
  email: "hello@example.com",
  topic: "contributing" as const,
  message: "I would like to help translate the app.",
};

describe("deliverInquiry", () => {
  it("does not claim delivery when email configuration is missing", async () => {
    await expect(deliverInquiry(inquiry, {})).rejects.toBeInstanceOf(ServiceConfigurationError);
  });

  it("sends the inquiry to the configured recipient", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 200 }));
    await deliverInquiry(inquiry, {
      RESEND_API_KEY: "test-key",
      INQUIRY_FROM_EMAIL: "TranslatoX <hello@example.com>",
      INQUIRY_TO_EMAIL: "toni.salmi1986@gmail.com",
    }, fetcher);

    const [, options] = fetcher.mock.calls[0];
    const payload = JSON.parse(String(options?.body));
    expect(payload.to).toEqual(["toni.salmi1986@gmail.com"]);
    expect(payload.reply_to).toBe(inquiry.email);
    expect(payload.text).toContain(inquiry.message);
  });
});
