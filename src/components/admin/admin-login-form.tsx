
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, Mail } from "lucide-react";

import { createClient } from "@/lib/supabase/client";

export function AdminLoginForm() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setLoading(true);

    const supabase = createClient();

    try {
      const { data: loginData, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError || !loginData.user) {
        setError("Invalid email or password.");
        return;
      }

      // Confirm this account actually has administrator access.
      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role, is_active")
          .eq("id", loginData.user.id)
          .maybeSingle();

      if (
        profileError ||
        !profile ||
        profile.role !== "admin" ||
        profile.is_active !== true
      ) {
        await supabase.auth.signOut();

        setError(
          "This account does not have administrator access."
        );

        return;
      }

      router.replace("/admin");
      router.refresh();

    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md bg-white p-8 shadow-sm sm:p-10">

      <div className="mb-8 text-center">
        <p className="font-editorial text-4xl">
          FAMILY
        </p>

        <p className="mt-2 text-[9px] tracking-[0.35em] text-[#777]">
          SHOPPING CENTRE
        </p>

        <div className="mx-auto mt-7 h-px w-16 bg-[#c7b99b]" />

        <h1 className="mt-7 font-editorial text-3xl">
          Administrator login
        </h1>

        <p className="mt-3 text-sm text-[#888]">
          Sign in to manage your store.
        </p>
      </div>

      <form onSubmit={handleLogin} className="space-y-5">

        <div>
          <label className="mb-2 block text-xs tracking-widest">
            EMAIL ADDRESS
          </label>

          <div className="flex items-center border border-[#dedbd5] px-4">
            <Mail size={17} className="text-[#999]" />

            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="admin@example.com"
              className="w-full bg-transparent px-3 py-4 text-sm outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs tracking-widest">
            PASSWORD
          </label>

          <div className="flex items-center border border-[#dedbd5] px-4">
            <LockKeyhole size={17} className="text-[#999]" />

            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="Enter your password"
              className="w-full bg-transparent px-3 py-4 text-sm outline-none"
            />
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-black py-4 text-xs tracking-[0.25em] text-white transition-colors hover:bg-[#333] disabled:opacity-50"
        >
          {loading ? "SIGNING IN..." : "SIGN IN"}
        </button>

      </form>

      <p className="mt-7 text-center text-[10px] tracking-widest text-[#999]">
        AUTHORIZED STORE ADMINISTRATORS ONLY
      </p>

    </div>
  );
}
