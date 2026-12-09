import type { Metadata, Viewport } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";

const roboto = Roboto({
  weight: ["300", "400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-roboto",
});

export const metadata: Metadata = {
  title: {
    default: "VMTS Toolbox",
    template: "%s | VMTS Toolbox",
  },
  description: "Tools and links for Van Marcke Trade Supply employees.",
  keywords: ["VMTS", "Van Marcke Trade Supply", "Toolbox", "Plumbing Supply"],
  // iPhone "Add to Home Screen": open full screen with the Toolbox name.
  appleWebApp: { capable: true, title: "Toolbox", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#00385a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${roboto.variable} h-full antialiased font-sans`}>
      <body className="min-h-full flex flex-col bg-vmts-background text-vmts-text">
        {children}
      </body>
    </html>
  );
}
