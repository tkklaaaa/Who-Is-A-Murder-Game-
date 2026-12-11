import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const TranslateSchema = z.object({
  text: z.string().trim().min(1).max(300),
  targetLang: z.enum(["th", "en", "zh"]),
});

const LANG_NAMES: Record<"th" | "en" | "zh", string> = {
  th: "natural Thai",
  en: "natural English",
  zh: "natural Simplified Chinese",
};

const GTX_CODES: Record<"th" | "en" | "zh", string> = {
  th: "th",
  en: "en",
  zh: "zh-CN",
};

async function translateWithGemini(
  text: string,
  targetLang: "th" | "en" | "zh"
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes("your-gemini-api-key")) return null;

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Translate this short chat message into ${LANG_NAMES[targetLang]}. If it is already in that language, return it as-is. Output ONLY the translated text with no quotes or extra commentary:\n\n${text}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 256,
      },
    }),
  });

  if (!res.ok) return null;
  const payload = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const out = payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  return out || null;
}

async function translateWithFallback(
  text: string,
  targetLang: "th" | "en" | "zh"
): Promise<string | null> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${GTX_CODES[targetLang]}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as [Array<[string, ...unknown[]]>];
  if (!Array.isArray(data?.[0])) return null;
  const joined = data[0].map((seg) => seg[0] ?? "").join("").trim();
  return joined || null;
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`translate:${ip}`, 60, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `แปลข้อความถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { text, targetLang } = TranslateSchema.parse(body);

    const translated =
      (await translateWithGemini(text, targetLang).catch(() => null)) ??
      (await translateWithFallback(text, targetLang).catch(() => null));

    if (!translated) {
      return NextResponse.json({ error: "Translation unavailable" }, { status: 503 });
    }

    return NextResponse.json({ translated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to translate";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
