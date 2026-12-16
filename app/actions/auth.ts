"use server"

import { signIn, signOut } from "@/auth"
import prisma from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { AuthError } from "next-auth"
import { redirect } from "next/navigation"
import { z } from "zod"

const registerSchema = z.object({
  name: z.string().min(1, "Name is required").max(100).trim(),
  email: z.string().email("Invalid email address").max(255).trim().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
})

export async function registerUser(formData: FormData) {
  // The schema trims and lowercases, so read the raw values here.
  const name = String(formData.get("name") ?? "")
  const email = String(formData.get("email") ?? "")
  const password = String(formData.get("password") ?? "")

  const result = registerSchema.safeParse({ name, email, password })
  if (!result.success) {
    return { error: result.error.issues[0]?.message || "Invalid input." }
  }

  const { name: validName, email: validEmail, password: validPassword } = result.data

  const existingUser = await prisma.user.findUnique({
    where: { email: validEmail }
  })

  if (existingUser) {
    return { error: "User with this email already exists" }
  }

  const hashedPassword = await bcrypt.hash(validPassword, 12)

  try {
    await prisma.user.create({
      data: {
        name: validName,
        email: validEmail,
        password: hashedPassword,
      }
    })
  } catch {
    return { error: "Something went wrong saving the user" }
  }

  redirect("/login?registered=true", 'replace')
}

export async function loginUser(formData: FormData) {
  try {
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    if (!email || !password) {
      return { error: "Email and password are required." }
    }

    await signIn("credentials", { email, password, redirect: false });
    redirect("/dashboard", 'replace');
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { error: "Invalid email or password." }
        default:
          return { error: "Something went wrong." }
      }
    }
    throw error;
  }
}

export async function logoutUser() {
  await signOut({ redirectTo: "/" })
}
