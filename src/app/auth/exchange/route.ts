import { NextRequest, NextResponse } from "next/server";
import { exchange } from "@/services/auth";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const ok =
    code && code.length <= 512 && (await exchange(code).catch(() => false));
  const path = !ok
    ? "/login?expired=1"
    : params.has("recovery")
      ? "/reset"
      : "/dashboard";
  const response = NextResponse.redirect(
    new URL(path, process.env.NEXT_PUBLIC_APP_URL),
  );
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
