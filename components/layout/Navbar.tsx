"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Search, Plus, LogIn, LogOut, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/Logo";
import type { Session } from "next-auth";
import { logoutUser } from "@/app/actions/auth";

const navLinks = [
  { href: "/recipes", label: "Browse Recipes" },
  { href: "/search", label: "Search" },
];

function UserAvatar({ name, image }: { name?: string | null; image?: string | null }) {
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt={name ?? "User"}
        className="w-8 h-8 rounded-full object-cover ring-2 ring-moss-green/30"
      />
    );
  }
  const initials = name
    ? name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";
  return (
    <div className="w-8 h-8 rounded-full bg-moss-green flex items-center justify-center text-beige text-xs font-bold font-inter">
      {initials}
    </div>
  );
}

export function Navbar({ session }: { session: Session | null }) {
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const isHomepage = pathname === "/";

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-profile-menu]")) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const user = session?.user;

  // The sign-in and register pages show their own centred logo, so skip the bar there.
  if (pathname === "/login" || pathname === "/register") return null;

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled || !isHomepage
          ? "glass border-b border-line shadow-sm"
          : "bg-transparent"
      )}
    >
      <nav className="max-w-7xl mx-auto px-6 lg:px-10 h-20 flex items-center justify-between">
        {/* Characterful Logo */}
        <Logo scrolled={scrolled || !isHomepage} />

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "font-inter text-sm font-medium transition-all duration-200 relative group",
                scrolled || !isHomepage
                  ? "text-dark-green hover:text-moss-green"
                  : "text-white/90 hover:text-white"
              )}
            >
              {link.label}
              <span className="absolute -bottom-0.5 left-0 w-0 h-0.5 bg-moss-green rounded-full group-hover:w-full transition-all duration-300" />
            </Link>
          ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/search"
            aria-label="Search recipes"
            className={cn(
              "p-2 rounded-lg transition-all duration-200",
              scrolled || !isHomepage
                ? "text-dark-green hover:bg-muted"
                : "text-white/80 hover:text-white hover:bg-white/10"
            )}
          >
            <Search className="w-5 h-5" />
          </Link>

          {user ? (
            <>
              <Link
                href="/dashboard/new"
                className="btn-accent text-sm px-4 py-2"
              >
                <Plus className="w-4 h-4" />
                Add Recipe
              </Link>

              {/* Profile dropdown */}
              <div className="relative" data-profile-menu>
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className={cn(
                    "flex items-center gap-2 px-2 py-1.5 rounded-xl transition-all duration-200",
                    scrolled || !isHomepage
                      ? "hover:bg-dark-green/5"
                      : "hover:bg-white/10"
                  )}
                  aria-label="User menu"
                >
                  <UserAvatar name={user.name} image={user.image} />
                  <span
                    className={cn(
                      "text-sm font-medium font-inter max-w-[100px] truncate",
                      scrolled || !isHomepage ? "text-dark-green" : "text-white"
                    )}
                  >
                    {user.name?.split(" ")[0] ?? "Account"}
                  </span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 transition-transform duration-200",
                      scrolled || !isHomepage ? "text-dark-green/60" : "text-white/70",
                      profileOpen && "rotate-180"
                    )}
                  />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-white border border-line rounded-xl shadow-lg py-1 z-50">
                    <div className="px-4 py-3 border-b border-line">
                      <p className="text-xs text-dark-green/50 font-inter">Signed in as</p>
                      <p className="text-sm font-semibold text-dark-green font-inter truncate">
                        {user.name ?? "User"}
                      </p>
                      <p className="text-xs text-dark-green/40 font-inter truncate">
                        {user.email}
                      </p>
                    </div>
                    <Link
                      href="/dashboard"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-dark-green hover:bg-dark-green/5 font-inter transition-colors"
                    >
                      My Dashboard
                    </Link>
                    <form action={logoutUser} className="w-full">
                      <button
                        type="submit"
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 font-inter transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link
              href="/login"
              className="btn-accent text-sm px-4 py-2"
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          className={cn(
            "md:hidden p-2 rounded-lg transition-all duration-200",
            scrolled || !isHomepage ? "text-dark-green" : "text-white"
          )}
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      {/* Mobile Nav */}
      {open && (
        <div className="md:hidden glass border-t border-line animate-slide-up">
          <div className="px-6 py-4 flex flex-col gap-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="text-dark-green font-medium text-base hover:text-moss-green transition-colors"
              >
                {link.label}
              </Link>
            ))}
            <hr className="border-line" />

            {user ? (
              <>
                {/* User info */}
                <div className="flex items-center gap-3 py-1">
                  <UserAvatar name={user.name} image={user.image} />
                  <div>
                    <p className="text-sm font-semibold text-dark-green font-inter">
                      {user.name ?? "User"}
                    </p>
                    <p className="text-xs text-dark-green/40 font-inter">{user.email}</p>
                  </div>
                </div>
                <hr className="border-line" />
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 text-dark-green font-medium"
                >
                  My Dashboard
                </Link>
                <Link
                  href="/dashboard/new"
                  onClick={() => setOpen(false)}
                  className="btn-accent justify-center text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Recipe
                </Link>
                <form action={logoutUser} className="w-full">
                  <button
                    type="submit"
                    className="flex w-full items-center gap-2 text-red-600 font-medium py-1"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </form>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 text-dark-green font-medium"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
