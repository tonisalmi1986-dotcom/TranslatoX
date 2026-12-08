import { NextResponse } from "next/server";
import { inquirySchema } from "@/lib/api-schema";
import { deliverInquiry } from "@/lib/inquiry-service";
import { ServiceConfigurationError } from "@/lib/translation-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a valid inquiry form." }, { status: 400 });
  }

  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check the inquiry form and try again." },
      { status: 400 },
    );
  }

  try {
    await deliverInquiry(parsed.data, {
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      INQUIRY_FROM_EMAIL: process.env.INQUIRY_FROM_EMAIL,
      INQUIRY_TO_EMAIL: process.env.INQUIRY_TO_EMAIL,
    });
    return NextResponse.json({ delivered: true });
  } catch (error) {
    if (error instanceof ServiceConfigurationError) {
      return NextResponse.json(
        { error: "Inquiry delivery is not configured. Set RESEND_API_KEY, INQUIRY_FROM_EMAIL, and INQUIRY_TO_EMAIL on the web server." },
        { status: 503 },
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Inquiry delivery failed. Please try again." },
      { status: 502 },
    );
  }
}
