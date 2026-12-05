import { headers } from "next/headers";
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: true,
  },
};

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Reading x-nonce opts all auth routes into dynamic SSR so Next.js 16
  // attaches the per-request CSP nonce to hydration scripts.
  await headers();
  return <>{children}</>;
}
