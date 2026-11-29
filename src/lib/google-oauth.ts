import crypto from "crypto";
import { validEmail } from "./contact-validation";
export const GOOGLE_FLOW_COOKIE = "wm_google_flow";
export const GOOGLE_FLOW_SECONDS = 600;
function secret() {
  const value = process.env.SESSION_SECRET || "";
  if (value.length < 32 || value.startsWith("replace")) throw new Error("Google sign-in needs a secure session configuration.");
  return value;
}
export function googleConfigured() { return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32 && !process.env.SESSION_SECRET.startsWith("replace")); }
export function safeReturnTo(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020]/.test(value)) return "/";
  try { const url = new URL(value,"https://memorica.invalid"); return url.origin === "https://memorica.invalid" && !url.pathname.startsWith("/api/auth/") ? url.pathname + url.search + url.hash : "/"; } catch { return "/"; }
}
export function googleRequestOrigin(req: { headers: Headers; nextUrl: { origin: string; protocol: string } }) {
  // Next.js normalizes loopback URLs to localhost in development. The browser's
  // host must remain consistent with the callback cookie and registered URI.
  const host = req.headers.get("host") || "";
  if (process.env.NODE_ENV !== "production" && /^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host)) return `${req.nextUrl.protocol}//${host}`;
  return req.nextUrl.origin;
}
export function googleRedirectUri(origin: string) {
  const url = new URL(process.env.GOOGLE_REDIRECT_URI || `${origin}/api/auth/google/callback`);
  if (url.origin !== origin || url.pathname !== "/api/auth/google/callback" || url.search || url.hash) throw new Error("Google callback URL does not match this website.");
  if (url.protocol !== "https:" && !["localhost","127.0.0.1"].includes(url.hostname)) throw new Error("Google sign-in requires HTTPS.");
  return url.toString();
}
export function newGoogleFlow(returnTo: string, claimInviteToken: string) {
  const flow = { state:crypto.randomBytes(32).toString("base64url"), verifier:crypto.randomBytes(32).toString("base64url"), returnTo:safeReturnTo(returnTo), claimInviteToken:claimInviteToken.slice(0,200), exp:Date.now()+GOOGLE_FLOW_SECONDS*1000 };
  const encoded = Buffer.from(JSON.stringify(flow)).toString("base64url");
  const signature = crypto.createHmac("sha256",secret()).update(encoded).digest("base64url");
  return {flow,cookie:`${encoded}.${signature}`,challenge:crypto.createHash("sha256").update(flow.verifier).digest("base64url")};
}
export function readGoogleFlow(cookie: string | undefined, state: string | null) {
  if (!cookie || !state) throw new Error("Missing Google sign-in request.");
  const [encoded,signature,...rest] = cookie.split(".");
  if (!encoded || !signature || rest.length) throw new Error("Invalid Google sign-in request.");
  const expected = crypto.createHmac("sha256",secret()).update(encoded).digest();
  const supplied = Buffer.from(signature,"base64url");
  if (supplied.length !== expected.length || !crypto.timingSafeEqual(expected,supplied)) throw new Error("Invalid Google sign-in request.");
  const flow = JSON.parse(Buffer.from(encoded,"base64url").toString()) as ReturnType<typeof newGoogleFlow>["flow"];
  if (typeof flow.state !== "string" || flow.state !== state || typeof flow.verifier !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(flow.verifier) || !Number.isFinite(flow.exp) || flow.exp <= Date.now()) throw new Error("Expired or mismatched Google sign-in request.");
  return {...flow,returnTo:safeReturnTo(flow.returnTo)};
}
export function verifiedGoogleProfile(value: unknown) {
  const p = value as Record<string,unknown>;
  if (!p || typeof p.sub !== "string" || !p.sub || p.email_verified !== true || typeof p.email !== "string" || !validEmail(p.email)) throw new Error("Google did not verify this account.");
  // Google is authoritative for Gmail and managed Workspace email ownership.
  if (!/@(?:gmail|googlemail)\.com$/i.test(p.email) && (typeof p.hd !== "string" || !p.hd)) throw new Error("Use a Gmail or Google Workspace account.");
  return {googleSub:p.sub,email:p.email.toLowerCase(),name:typeof p.name === "string" ? p.name : p.email,avatarUrl:typeof p.picture === "string" && p.picture.startsWith("https://") ? p.picture : undefined};
}
