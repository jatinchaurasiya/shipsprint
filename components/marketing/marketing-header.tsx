import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ShipSprintLogo } from "@/components/brand/logo";
import { MobileMenu } from "@/components/marketing/mobile-menu";

export function MarketingHeader({ activePath = "/" }: { activePath?: "/" | "/pricing" | "/faq" | "/blog" }) {
  const navClass = (active: boolean) =>
    active
      ? "whitespace-nowrap text-[#131313] font-semibold dark:text-white"
      : "whitespace-nowrap transition-colors hover:text-[#131313] active:text-[#131313] dark:hover:text-white";

  return (
    <div className="sticky top-0 z-[300] px-4 pt-4">
      <header className="mx-auto flex min-h-14 w-full max-w-3xl items-center justify-between gap-3 rounded-full border border-zinc-200 bg-white/95 py-1.5 pl-4 pr-2 shadow-[0_8px_24px_-12px_rgb(0,0,0,0.18)] sm:bg-white/90 sm:py-2 sm:pl-5 sm:backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95 sm:dark:bg-zinc-900/90">
        <ShipSprintLogo href="/" size="sm" />
        <nav
          aria-label="Primary"
          className="hidden items-center gap-5 text-[13px] font-medium text-[#505050] sm:flex dark:text-zinc-300"
        >
          <Link href="/#impacts" className={navClass(false)}>
            Overview
          </Link>
          <Link href="/#features" className={navClass(false)}>
            Features
          </Link>
          <Link href="/#how" className={navClass(false)}>
            How it works
          </Link>
          <Link href="/pricing" className={navClass(activePath === "/pricing")}>
            Pricing
          </Link>
          <Link href="/faq" className={navClass(activePath === "/faq")}>
            FAQ
          </Link>
          <Link href="/blog" className={navClass(activePath === "/blog")}>
            Blog
          </Link>
        </nav>
        <div className="flex items-center gap-1.5 leading-none sm:gap-2">
          <Link
            href="/login"
            className="hidden min-h-[44px] items-center whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium text-[#505050] transition-colors hover:text-[#131313] active:text-[#131313] sm:inline-flex sm:min-h-0 sm:py-2 dark:text-zinc-300 dark:hover:text-white"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            data-ml-goal="signup_click"
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#131313] px-4 text-[13px] font-medium text-white transition-colors hover:bg-black active:bg-black active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 sm:min-h-0 sm:py-2 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-white"
          >
            <span>Get started</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <MobileMenu />
        </div>
      </header>
    </div>
  );
}
