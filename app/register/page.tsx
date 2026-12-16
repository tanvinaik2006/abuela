import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Create an Account" };

export default function RegisterPage() {
  return (
    <AuthShell title="Join ABUELA" subtitle="Start preserving your family recipes">
      <RegisterForm />
    </AuthShell>
  );
}
