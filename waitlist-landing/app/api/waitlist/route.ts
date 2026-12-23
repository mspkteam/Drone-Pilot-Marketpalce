import { NextResponse } from "next/server";

function marketplaceApiOrigin(): string | null {
  const url =
    process.env.WAITLIST_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_WAITLIST_API_URL?.trim();
  return url || null;
}

function clientIp(request: Request): string | null {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const forwarded = request.headers.get("x-forwarded-for")?.trim();
  if (!forwarded) return null;
  return forwarded.split(",")[0]?.trim() || null;
}

export async function POST(request: Request) {
  const apiOrigin = marketplaceApiOrigin();
  if (!apiOrigin) {
    return NextResponse.json(
      { error: "Waitlist API is not configured." },
      { status: 503 },
    );
  }

  try {
    const body = await request.json();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    const ip = clientIp(request);
    if (ip) {
      headers["x-forwarded-for"] = ip;
    }

    const upstream = await fetch(
      `${apiOrigin.replace(/\/$/, "")}/api/waitlist`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
      },
    );

    const text = await upstream.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      return NextResponse.json(
        { error: "Could not reach waitlist service." },
        { status: 502 },
      );
    }

    return NextResponse.json(data ?? { error: "Could not join waitlist." }, {
      status: upstream.status,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not reach waitlist service." },
      { status: 502 },
    );
  }
}
