import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In — ShipSprint",
  description:
    "Sign in to manage, preview and publish your app landing pages, connect store links and track store taps.",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "/login",
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
