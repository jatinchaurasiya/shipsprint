import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Your Free ShipSprint Account",
  description:
    "Start free: launch an App Store and Google Play landing page with device previews and a shipsprint.site subdomain in minutes.",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "/signup",
  },
};

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
