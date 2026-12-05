import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextResponse, type NextRequest } from "next/server";
import { ipAddress } from "@vercel/functions";

const redisURL = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

//initialize the redis instance
const redis = new Redis({
  url: redisURL,
  token: redisToken,
});

//implement rate limiter
const rateLimiter = {
  anonymous: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "1 h"),
    prefix: "@upstash/ratelimit",
    analytics: true,
  }),
  pro: new Ratelimit({
    redis: redis,
    limiter: Ratelimit.slidingWindow(10, "1 h"),
    prefix: "@upstash/ratelimit",
    analytics: true,
  }),
};

function buildRateLimitResponse(
  limit: number,
  remaining: number,
  reset: number,
  message: string,
) {
  return NextResponse.json(
    {
      success: false,
      error: message,
    },
    {
      status: 429,
      headers: {
        "X-Ratelimit-Limit": limit.toString(),
        "X-RateLimit-Remaining": remaining.toString(),
        "X-RateLimit-Reset": reset.toString(),
      },
    },
  );
}
// M0: the Auth.js session checks and the V1 route rules are gone with their
// routes. M1 adds Better Auth session checks and per-route limits here.
export async function proxy(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const parsedIp = forwardedFor ? forwardedFor.split(",")[0].trim() : undefined;
  const identifier = parsedIp ?? ipAddress(request) ?? "anonymous";

  const { success, limit, remaining, reset } =
    await rateLimiter.pro.limit(identifier);
  if (!success) {
    return buildRateLimitResponse(limit, remaining, reset, "Too many requests");
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
