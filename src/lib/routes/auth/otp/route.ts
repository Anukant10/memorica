import { NextResponse } from "next/server";
export async function POST(_req: Request) {
  return NextResponse.json({error:"Phone and code sign-in are no longer available. Continue with Google."},{status:410});
}
