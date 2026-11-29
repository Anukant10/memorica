"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  UserDTO,
  WeddingDTO,
  RsvpStatus,
  encodeUserHintHeader,
} from "@/lib/types";
import { CheckCircle2, Chrome, Lock, X } from "lucide-react";

export interface HostedWeddingSummary extends WeddingDTO {
  myRole?: "owner" | "co_admin";
  stats: {
    totalGuests: number;
    invitedCount?: number;
    remainingCount?: number;
    yesCount: number;
    noCount: number;
    maybeCount: number;
    pendingCount: number;
    registeredGuests: number;
    conflictCount: number;
    updatesCount: number;
  };
}

export interface InvitedWeddingSummary extends WeddingDTO {
  myRole?: "close_family" | "guest";
  canAccessFamily?: boolean;
  myRsvpStatus: RsvpStatus;
  myInviteToken?: string;
  updatesCount: number;
}

export interface AuthModalOptions {
  title?: string;
  subtitle?: string;
  claimInviteToken?: string;
  prefillName?: string;
  prefillEmail?: string;
  prefillPhone?: string;
  onSuccess?: (user: UserDTO) => void;
}

interface AuthContextValue {
  user: UserDTO | null;
  hostedWeddings: HostedWeddingSummary[];
  invitedWeddings: InvitedWeddingSummary[];
  loading: boolean;
  googleOAuthConfigured: boolean;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
  openAuthModal: (options?: AuthModalOptions) => void;
  closeAuthModal: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [hostedWeddings, setHostedWeddings] = useState<HostedWeddingSummary[]>(
    []
  );
  const [invitedWeddings, setInvitedWeddings] = useState<
    InvitedWeddingSummary[]
  >([]);
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalOptions, setModalOptions] = useState<AuthModalOptions>({});

  const refreshAuth = useCallback(async () => {
    try {
      let cachedUser: UserDTO | null = null;
      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem("wm_cached_user");
          if (raw) cachedUser = JSON.parse(raw);
        } catch {
          cachedUser = null;
        }
      }
      const res = await fetch("/api/auth/session", {
        cache: "no-store",
        credentials: "same-origin",
        headers: {
          ...encodeUserHintHeader(cachedUser),
        },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        if (typeof window !== "undefined") {
          if (data.user) {
            window.localStorage.setItem(
              "wm_cached_user",
              JSON.stringify(data.user)
            );
          } else {
            window.localStorage.removeItem("wm_cached_user");
          }
        }
        setHostedWeddings(data.hostedWeddings || []);
        setInvitedWeddings(data.invitedWeddings || []);
        setGoogleOAuthConfigured(Boolean(data.googleOAuthConfigured));
      }
    } catch (e) {
      console.error("Failed to fetch session:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const signOut = useCallback(async () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("wm_cached_user");
    }
    await fetch("/api/auth/session", {
      method: "DELETE",
      credentials: "same-origin",
    });
    setUser(null);
    setHostedWeddings([]);
    setInvitedWeddings([]);
  }, []);

  const openAuthModal = useCallback((options?: AuthModalOptions) => {
    setModalOptions(options || {});
    setModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        hostedWeddings,
        invitedWeddings,
        loading,
        googleOAuthConfigured,
        refreshAuth,
        signOut,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}

      {modalOpen && (
        <div role="dialog" aria-modal="true" aria-label="Sign in to Memorica" className="sheet-overlay fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/40 sm:p-4 backdrop-blur-sm">
          <div className="sheet-panel relative w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#ffffff] p-5 sm:p-6 shadow-2xl border border-rose-100 space-y-5">
            <button
              type="button"
              onClick={closeAuthModal}
              className="absolute right-4 top-4 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-1 pr-6">
              <h2 className="font-serif text-xl font-bold text-stone-900">
                {modalOptions.title || "Sign in or Create Account"}
              </h2>
              <p className="text-xs text-stone-500">
                {modalOptions.subtitle ||
                  "Continue with Google to manage your celebrations and access your invitations."}
              </p>
            </div>

            {modalOptions.claimInviteToken && (
              <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  Verifying your account will automatically link your RSVP and
                  unlock live wedding updates.
                </div>
              </div>
            )}

            {googleOAuthConfigured ? <a href={`/api/auth/google?returnTo=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname + window.location.search : "/")}&claimInviteToken=${encodeURIComponent(modalOptions.claimInviteToken || "")}`} className="w-full min-h-12 flex items-center justify-center gap-3 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-800 shadow-sm hover:bg-stone-50"><Chrome className="h-5 w-5 text-emerald-700"/>Continue with Google</a> : <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Google sign-in is being set up. Please try again once the organizer has completed the configuration.</p>}
            <p className="text-xs text-stone-500">Choose your Google account to continue. Memorica never sees your Google password.</p>

            <div className="flex items-center justify-center gap-1.5 pt-2 border-t border-stone-100 text-[11px] text-stone-400">
              <Lock className="h-3 w-3" />
              <span>Secure sign-in • Private event access</span>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
