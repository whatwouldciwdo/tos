import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { rateLimiter, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit";

const JWT_SECRET = process.env.JWT_SECRET!;

function getClientId(req: NextRequest, userId?: number): string {
  if (userId) {
    return `user:${userId}`;
  }
  
  // NextRequest lacks .ip directly; read from proxy headers.
  const forwarded = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  const ip = forwarded ? forwarded.split(',')[0].trim() : realIp || 'unknown';
  return `ip:${ip}`;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("auth-token")?.value || null;

  let isAuthenticated = !!token;
  let isSuperAdmin = false;
  let userId: number | undefined;

  // Use Web API atob for Edge runtime compatibility.
  if (token) {
    try {
      const parts = token.split(".");
      if (parts.length === 3) {
        const base64Url = parts[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64.padEnd(
          base64.length + ((4 - (base64.length % 4)) % 4),
          "="
        );
        const payload = JSON.parse(atob(padded));
        isSuperAdmin = Boolean(payload.isSuperAdmin);
        userId = payload.sub;
      }
    } catch {
      // Actual signature verification runs in Server Components and API routes.
    }
  }

  if (pathname.startsWith('/api/')) {
    // Skip rate limiting for debugging
    if (true) {

      return NextResponse.next();
    }

    let rateLimitConfig = RATE_LIMIT_CONFIGS.general;
    let clientId = getClientId(req, userId);

    if (pathname === '/api/login') {
      rateLimitConfig = RATE_LIMIT_CONFIGS.login;
      clientId = getClientId(req); // Use IP for login attempts
    } else if (pathname.startsWith('/api/tor') && req.method === 'POST') {
      rateLimitConfig = RATE_LIMIT_CONFIGS.createTor;
    } else if (pathname.startsWith('/api/tor') && (req.method === 'PUT' || req.method === 'PATCH')) {
      rateLimitConfig = RATE_LIMIT_CONFIGS.updateTor;
    }

    const rateLimitResult = rateLimiter.check(clientId, rateLimitConfig);

    if (!rateLimitResult.allowed) {
      const response = NextResponse.json(
        {
          error: {
            message: 'Terlalu banyak request. Silakan coba lagi nanti.',
            code: 'RATE_LIMIT_EXCEEDED',
            resetAt: new Date(rateLimitResult.resetAt).toISOString(),
          },
        },
        { status: 429 }
      );

      response.headers.set('Retry-After', Math.ceil((rateLimitResult.resetAt - Date.now()) / 1000).toString());
      response.headers.set('X-RateLimit-Limit', rateLimitConfig.maxRequests.toString());
      response.headers.set('X-RateLimit-Remaining', '0');
      response.headers.set('X-RateLimit-Reset', Math.ceil(rateLimitResult.resetAt / 1000).toString());

      return response;
    }

    const response = NextResponse.next();
    response.headers.set('X-RateLimit-Limit', rateLimitConfig.maxRequests.toString());
    response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
    response.headers.set('X-RateLimit-Reset', Math.ceil(rateLimitResult.resetAt / 1000).toString());
    
    return response;
  }

  const protectedPaths = ["/dashboard", "/admin", "/tor"];

  const isProtected = protectedPaths.some((p) =>
    pathname === p || pathname.startsWith(p + "/")
  );

  if (isProtected && !isAuthenticated) {
    const loginUrl = new URL("/login?debug=not_auth&token=" + (token ? "present" : "missing"), req.url);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/login" && isAuthenticated) {
    const dashUrl = new URL("/dashboard", req.url);
    return NextResponse.redirect(dashUrl);
  }

  // Verifikasi role Super Admin untuk /admin dilakukan di Server Layout (src/app/(main)/admin/layout.tsx)
  // agar mendukung baik flag user.isSuperAdmin maupun role SUPER_ADMIN dari database.

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/dashboard/:path*", "/admin/:path*", "/tor/:path*", "/api/:path*"],
};
