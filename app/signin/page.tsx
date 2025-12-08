"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";

export default function SignInPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated" && session?.user?.email) {
      router.replace("/app");
    }
  }, [status, session, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <p className="text-sm text-slate-400">Preparing your workspace…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-slate-800 bg-slate-900/60 p-8 shadow-2xl">
        <div className="space-y-2 text-center">
          <p className="text-sm uppercase tracking-wide text-slate-400">
            ResumeSignal
          </p>
          <h1 className="text-2xl font-semibold">Sign in to continue</h1>
          <p className="text-sm text-slate-400">
            Sign in with Google or LinkedIn to access ResumeSignal.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: "/app" })}
            className="w-full inline-flex items-center justify-center rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
          >
            Continue with Google
          </button>
          <button
            type="button"
            onClick={() => signIn("linkedin", { callbackUrl: "/app" })}
            className="w-full inline-flex items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:border-slate-500"
          >
            Continue with LinkedIn
          </button>
        </div>

        <p className="text-center text-xs text-slate-500">
          Need help? Email support@resumesignal.com
        </p>
      </div>
    </div>
  );
}
