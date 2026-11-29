"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Lock, Sparkles } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [notice,setNotice] = useState("");
  useEffect(()=>{const query = new URLSearchParams(window.location.search); if(query.has("error"))setNotice("Google sign-in was cancelled or could not be completed. Please try again."); else if(query.get("notice")==="google_oauth_unconfigured")setNotice("Google sign-in is not configured for this website yet. Please contact the organizer.");},[]);
  const { user, loading, openAuthModal } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm space-y-5">
        <img
          src="/illustrations/invite-envelope.jpg"
          alt="Indian festive emerald invitation envelope with marigold blooms and glowing brass diya"
          className="mx-auto h-36 w-auto object-contain mix-blend-multiply"
        />
        <div className="space-y-1.5">
          <h1 className="font-serif text-2xl font-bold text-stone-900">
            Welcome to Memorica
          </h1>
          <p className="text-xs text-stone-500 leading-relaxed">
            Sign in with your Google account to manage your celebrations,
            track RSVPs, and access your invitations.
          </p>
        </div>

        {notice && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{notice}</p>}
        <button
          type="button"
          onClick={() =>
            openAuthModal({
              onSuccess: () => router.push("/"),
            })
          }
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-xs font-semibold text-white shadow-sm hover:bg-rose-800 transition"
        >
          <Sparkles className="h-4 w-4" />
          Sign In or Create Account
        </button>

        <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-stone-400">
          <Lock className="h-3 w-3" />
          <span>Verified account access</span>
        </div>
      </div>
    </div>
  );
}
