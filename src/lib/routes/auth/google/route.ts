import { NextRequest, NextResponse } from "next/server";
import { GOOGLE_FLOW_COOKIE, GOOGLE_FLOW_SECONDS, googleConfigured, googleRequestOrigin, googleRedirectUri, newGoogleFlow } from "@/lib/google-oauth";
export async function GET(req: NextRequest) {
  const origin = googleRequestOrigin(req);
  if (!googleConfigured()) return NextResponse.redirect(new URL("/login?notice=google_oauth_unconfigured",origin));
  try {
    const {flow,cookie,challenge} = newGoogleFlow(req.nextUrl.searchParams.get("returnTo") || "/",req.nextUrl.searchParams.get("claimInviteToken") || "");
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID!,redirect_uri:googleRedirectUri(origin),response_type:"code",scope:"openid email profile",state:flow.state,code_challenge:challenge,code_challenge_method:"S256",prompt:"select_account"}).toString();
    const response = NextResponse.redirect(url);
    response.cookies.set(GOOGLE_FLOW_COOKIE,cookie,{httpOnly:true,secure:req.nextUrl.protocol === "https:",sameSite:"lax",path:"/api/auth/google",maxAge:GOOGLE_FLOW_SECONDS});
    response.headers.set("Cache-Control","no-store");
    return response;
  } catch { return NextResponse.redirect(new URL("/login?notice=google_oauth_unconfigured",origin)); }
}
