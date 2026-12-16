"use client";

import { useState } from "react";
import Link from "next/link";
import { loginUser } from "@/app/actions/auth";
import { FormMessage } from "./AuthShell";

export function LoginForm({ registered }: { registered: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    // On success the server action redirects; it only returns when sign-in failed.
    const result = await loginUser(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <>
      {registered && !error && (
        <FormMessage tone="success">Your account is ready. Sign in to start preserving recipes.</FormMessage>
      )}
      {error && <FormMessage tone="error">{error}</FormMessage>}

      <form action={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium text-dark-green mb-1 font-inter">
            Email
          </label>
          <input id="login-email" type="email" name="email" required autoComplete="email" className="input-abuela" placeholder="nani@example.com" />
        </div>
        <div>
          <label htmlFor="login-password" className="block text-sm font-medium text-dark-green mb-1 font-inter">
            Password
          </label>
          <input id="login-password" type="password" name="password" required autoComplete="current-password" className="input-abuela" placeholder="••••••••" />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full justify-center mt-4 disabled:opacity-70">
          {loading ? "Signing in…" : "Sign In"}
        </button>
      </form>

      <p className="text-center mt-6 text-dark-green/60 font-inter text-sm">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-dark-green font-semibold hover:underline">
          Register here
        </Link>
      </p>
    </>
  );
}
