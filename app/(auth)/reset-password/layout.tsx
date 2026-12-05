import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Choose a New Password — ShipSprint",
  description: "Set a new password for your ShipSprint account.",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "/reset-password",
  },
};

export default function ResetPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
