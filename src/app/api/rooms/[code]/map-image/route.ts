import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRoomByCode, updateRoomByCode } from "@/lib/store";

const IMAGE_MODELS = [
  "gemini-2.5-flash-image",
  "gemini-2.0-flash-exp-image-generation",
];

async function generateMapImageWithGemini(
  location: string,
  roomNames: string[],
  crimeSceneName?: string
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes("your-gemini-api-key")) return null;

  const prompt = `Top-down 2D bird's-eye view illustrated board game map floor plan (like Among Us / Cluedo / detective tabletop RPG battlemap) of: "${location}".
Show a clean rectangular architectural building layout divided into ${roomNames.length} distinct connected rooms with wide hallways and doorways matching these zones: ${roomNames.join(", ")}${
    crimeSceneName ? ` (highlight the "${crimeSceneName}" room with subtle dramatic moody crimson lighting)` : ""
  }.
Include realistic top-down furniture, props, floor textures, and clear thick walls separating each room.
Style: crisp colorful 2D game map illustration, high readability, clean top-down 90-degree orthographic view.
CRITICAL: DO NOT draw any text, words, letters, numbers, labels, or watermarks anywhere on the image.`;

  for (const model of IMAGE_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ["IMAGE", "TEXT"],
          },
        }),
      });

      if (!res.ok) continue;

      const payload = (await res.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              inlineData?: { mimeType?: string; data?: string };
              inline_data?: { mime_type?: string; data?: string };
            }>;
          };
        }>;
      };

      const parts = payload.candidates?.[0]?.content?.parts ?? [];
      for (const part of parts) {
        const inline = part.inlineData ?? part.inline_data;
        if (inline?.data) {
          const mime =
            ("mimeType" in inline ? inline.mimeType : undefined) ??
            ("mime_type" in inline ? inline.mime_type : undefined) ??
            "image/png";
          return `data:${mime};base64,${inline.data}`;
        }
      }
    } catch {
      // try next model
    }
  }

  return null;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`map_image:${ip}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `สร้างรูปแผนที่ถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const { code } = await context.params;
    const room = await getRoomByCode(code);
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    // Return cached map image if already generated for this round
    if (room.public_case?.map_image_url) {
      return NextResponse.json({ map_image_url: room.public_case.map_image_url, cached: true });
    }

    const rooms = room.public_case?.location_map?.rooms ?? [];
    if (rooms.length === 0) {
      return NextResponse.json({ error: "No floor plan data yet" }, { status: 400 });
    }

    const crimeScene = rooms.find((r) => r.is_crime_scene)?.name;
    const imageUrl = await generateMapImageWithGemini(
      room.location,
      rooms.map((r) => r.name),
      crimeScene
    );

    if (!imageUrl) {
      return NextResponse.json(
        { error: "Image model unavailable for current API key" },
        { status: 503 }
      );
    }

    await updateRoomByCode(code, {
      public_case: {
        ...(room.public_case ?? {}),
        map_image_url: imageUrl,
      },
    });

    return NextResponse.json({ map_image_url: imageUrl, cached: false });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to generate map image";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
