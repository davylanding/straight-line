"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Footer from "@/components/Footer";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
    if (!url || url.includes("your-project-id") || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setError(
        "Supabase isn't connected yet. Put your Project URL and anon key in .env.local (locally) or in Vercel's Environment Variables, then restart / redeploy."
      );
      return;
    }

    setBusy(true);
    let data, error;
    try {
      const supabase = createClient();
      ({ data, error } =
        mode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password }));
    } catch {
      setBusy(false);
      setError("Can't reach Supabase. Check that NEXT_PUBLIC_SUPABASE_URL is your real Project URL and that the project isn't paused.");
      return;
    }
    setBusy(false);
    if (error) {
      setError(
        error.message === "Failed to fetch" || error.name === "AuthRetryableFetchError"
          ? "Can't reach Supabase. Check that NEXT_PUBLIC_SUPABASE_URL is your real Project URL and that the project isn't paused."
          : error.message === "Invalid login credentials"
            ? "Wrong email or password. New here? Tap “Create an account” below."
            : error.message
      );
      return;
    }
    if (mode === "signup" && !data.session) {
      setError("Account created, but email confirmation is still on in Supabase. Turn it off (see README) and sign in.");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto px-6">
      <div className="flex flex-1 flex-col justify-center">
        <div className="mb-10">
          <div className="mb-5 flex items-center gap-2">
            <span className="block h-1.5 w-10 rounded-full bg-slate-900" />
            <span className="text-sm font-semibold tracking-wide text-slate-500">Straight Line</span>
          </div>
          <h1 className="whitespace-pre-line text-3xl font-bold leading-tight tracking-tight">
            {mode === "login" ? "Welcome back." : "Plan less.\nDo more."}
          </h1>
          <p className="mt-2 text-slate-500">
            Type it like you&apos;d say it. Straight Line puts it in the right place.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 outline-none focus:border-slate-900"
          />
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder="Password (6+ characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 outline-none focus:border-slate-900"
          />
          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
          <button
            disabled={busy}
            className="w-full rounded-2xl bg-slate-900 py-3.5 font-semibold text-white transition active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? "One sec…" : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>

        <button
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError(null);
          }}
          className="mt-5 text-sm text-slate-500"
        >
          {mode === "login" ? (
            <>New here? <span className="font-semibold text-slate-900">Create an account</span></>
          ) : (
            <>Have an account? <span className="font-semibold text-slate-900">Log in</span></>
          )}
        </button>
      </div>
      <Footer />
    </main>
  );
}
