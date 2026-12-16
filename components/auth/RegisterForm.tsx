"use client";

import { useState } from "react";
import Link from "next/link";
import { registerUser } from "@/app/actions/auth";
import { FormMessage } from "./AuthShell";

export function RegisterForm() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    // On success the server action redirects to /login?registered=true.
    const result = await registerUser(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <>
      {error && <FormMessage tone="error">{error}</FormMessage>}

      <form action={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="register-name" className="block text-sm font-medium text-dark-green mb-1 font-inter">
            Full Name
          </label>
          <input id="register-name" type="text" name="name" required maxLength={100} autoComplete="name" className="input-abuela" placeholder="Maria Rodriguez" />
        </div>
        <div>
          <label htmlFor="register-email" className="block text-sm font-medium text-dark-green mb-1 font-inter">
            Email
          </label>
          <input id="register-email" type="email" name="email" required autoComplete="email" className="input-abuela" placeholder="maria@example.com" />
        </div>
        <div>
          <label htmlFor="register-password" className="block text-sm font-medium text-dark-green mb-1 font-inter">
            Password
          </label>
          <input id="register-password" type="password" name="password" required minLength={8} maxLength={128} autoComplete="new-password" className="input-abuela" placeholder="At least 8 characters" />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full justify-center mt-4 disabled:opacity-70">
          {loading ? "Creating Account…" : "Create Account"}
        </button>
      </form>

      <p className="text-center mt-6 text-dark-green/60 font-inter text-sm">
        Already have an account?{" "}
        <Link href="/login" className="text-dark-green font-semibold hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
