import { NextResponse } from "next/server";
import { translationSchema } from "@/lib/api-schema";
import { ServiceConfigurationError, translatePhrase } from "@/lib/translation-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a valid JSON translation request." }, { status: 400 });
  }

  const parsed = translationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check your translation request." },
      { status: 400 },
    );
  }

  try {
    const result = await translatePhrase(parsed.data, {
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
      OPENAI_MODEL: process.env.OPENAI_MODEL,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ServiceConfigurationError) {
      return NextResponse.json(
        { error: "AI translation is not configured yet. Add OPENAI_API_KEY to the web server environment." },
        { status: 503 },
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Translation failed. Please try again." },
      { status: error instanceof Error && error.name === "TranslationProviderError" ? 502 : 500 },
    );
  }
}
