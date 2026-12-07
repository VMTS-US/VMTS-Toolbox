import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";

const roboto = Roboto({
  weight: ["400", "500", "700", "900"],
  subsets: ["latin"],
  variable: "--font-roboto",
});

export const metadata: Metadata = {
  title: {
    default: "VMTS Learning Center",
    template: "%s | VMTS Learning Center",
  },
  description: "Official internal training and employee development platform for Van Marcke Trade Supply.",
  keywords: ["VMTS", "Van Marcke Trade Supply", "Learning Center", "Employee Training", "SCORM", "Plumbing Supply"],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "32x32" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${roboto.variable} h-full antialiased font-sans`}>
      <body className="min-h-full flex flex-col bg-background text-foreground font-roboto">
        {children}
      </body>
    </html>
  );
}
