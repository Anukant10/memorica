import { NextRequest, NextResponse } from "next/server";
import { googleConfigured, googleRedirectUri, googleRequestOrigin } from "@/lib/google-oauth";

// This check deliberately has no database or account dependencies.
export async function GET(req: NextRequest) {
  let configured = googleConfigured();
  if (configured) {
    try { googleRedirectUri(googleRequestOrigin(req)); }
    catch { configured = false; }
  }
  return NextResponse.json({ googleOAuthConfigured: configured }, {
    headers: { "Cache-Control": "no-store" },
  });
}
