import { isIP } from "node:net";
import { NextResponse } from "next/server";
const buckets = new Map<string, number[]>();
export function guard(req: Request, scope: string, max: number, seconds = 60) {
  const origin = req.headers.get("origin");
  if (
    (origin &&
      origin !== "https://" + req.headers.get("host") &&
      origin !== "http://" + req.headers.get("host")) ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return NextResponse.json(
      { message: "Yêu cầu không hợp lệ." },
      { status: 403 },
    );
  const header = process.env.TRUSTED_IP_HEADER;
  const ip = header ? req.headers.get(header)?.trim() : "";
  const key = scope + ":" + (ip && isIP(ip) ? ip : "shared");
  const now = Date.now();
  const seen = (buckets.get(key) ?? []).filter((t) => t > now - seconds * 1000);
  if (seen.length >= max) {
    const retryAfter = Math.ceil((seen[0] + seconds * 1000 - now) / 1000);
    return NextResponse.json(
      { message: "Quá nhiều yêu cầu. Vui lòng thử lại sau.", retryAfter },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
          "Cache-Control": "no-store",
        },
      },
    );
  }
  if (buckets.size >= 10000 && !buckets.has(key))
    buckets.delete(buckets.keys().next().value!);
  buckets.set(key, [...seen, now]);
}
