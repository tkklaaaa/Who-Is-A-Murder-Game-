import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const ALLOWED_LANGS: Record<string, string> = {
  th: "th",
  en: "en",
  zh: "zh-CN",
};

export async function GET(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`tts:${ip}`, 120, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many TTS requests" },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const rawText = (searchParams.get("text") || "").trim();
    const langParam = searchParams.get("lang") || "th";
    const tl = ALLOWED_LANGS[langParam] ?? "th";

    if (!rawText) {
      return NextResponse.json({ error: "Missing text" }, { status: 400 });
    }

    // Keep within single TTS utterance limit
    const text = rawText.slice(0, 200);
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
      tl
    )}&q=${encodeURIComponent(text)}`;

    const upstream = await fetch(ttsUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Referer: "https://translate.google.com/",
      },
    });

    if (!upstream.ok) {
      return NextResponse.json({ error: "TTS upstream unavailable" }, { status: 502 });
    }

    const audioBuffer = await upstream.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "TTS failed" }, { status: 500 });
  }
}
