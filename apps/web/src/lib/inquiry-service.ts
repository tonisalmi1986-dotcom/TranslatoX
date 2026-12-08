import type { InquiryInput } from "./api-schema";
import { ServiceConfigurationError } from "./translation-service";

type InquiryEnvironment = {
  RESEND_API_KEY?: string;
  INQUIRY_FROM_EMAIL?: string;
  INQUIRY_TO_EMAIL?: string;
};

export async function deliverInquiry(
  inquiry: InquiryInput,
  env: InquiryEnvironment,
  fetcher: typeof fetch = fetch,
) {
  const required = ["RESEND_API_KEY", "INQUIRY_FROM_EMAIL", "INQUIRY_TO_EMAIL"] as const;
  const missing = required.filter((key) => !env[key]?.trim());
  if (missing.length) {
    throw new ServiceConfigurationError([...missing]);
  }

  let response: Response;
  try {
    response = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.INQUIRY_FROM_EMAIL,
        to: [env.INQUIRY_TO_EMAIL],
        reply_to: inquiry.email,
        subject: `TranslatoX inquiry: ${inquiry.topic}`,
        text: [
          `From: ${inquiry.name} <${inquiry.email}>`,
          `Topic: ${inquiry.topic}`,
          "",
          inquiry.message,
        ].join("\n"),
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error("The email service could not be reached. Please try again shortly.");
  }

  if (!response.ok) {
    throw new Error("The email service could not deliver this inquiry.");
  }
}
