"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const MOBILE_NAV_LINKS = [
  { label: "Overview", href: "/#impacts" },
  { label: "Features", href: "/#features" },
  { label: "How it works", href: "/#how" },
  { label: "Flagship layout", href: "/examples" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/faq" },
  { label: "Blog", href: "/blog" },
  { label: "Best builders", href: "/best/app-landing-page-builders" },
  { label: "Indie devs", href: "/for/indie-makers" },
  { label: "Privacy generator", href: "/tools/privacy-policy-generator" },
  { label: "About", href: "/about" },
];

export function MobileMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="sm:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav-menu"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#131313] transition-colors hover:bg-zinc-100 active:bg-zinc-200 dark:text-zinc-100 dark:hover:bg-zinc-800"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      {open && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="fixed inset-x-4 top-[76px] z-[310] rounded-3xl border border-zinc-200 bg-white p-3 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.22)] dark:border-zinc-800 dark:bg-zinc-900"
        >
          <ul className="grid grid-cols-2 gap-1">
            {MOBILE_NAV_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-[#262424] transition-colors hover:bg-zinc-100 active:bg-zinc-200 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-2 border-t border-zinc-200 pt-2 dark:border-zinc-800">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-zinc-200 text-sm font-medium text-[#131313] transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              Sign in
            </Link>
          </div>
        </nav>
      )}
    </div>
  );
}
