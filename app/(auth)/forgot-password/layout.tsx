import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset Your Password — ShipSprint",
  description:
    "Enter your account email and we'll send you a link to reset your ShipSprint password.",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "/forgot-password",
  },
};

export default function ForgotPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
