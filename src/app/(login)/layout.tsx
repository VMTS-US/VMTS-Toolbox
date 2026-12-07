import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In | VMTS Learning Center",
  description: "Sign in to access the VMTS Internal Learning Center",
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
