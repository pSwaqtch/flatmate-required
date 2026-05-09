import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlatMate Required | Find Flats and Flatmates for Students",
  description: "A premium platform for university students to find flats and flatmates. Secure, verified, and easy to use.",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nosnippet: true,
    noimageindex: true,
  },
};

import { AuthProvider } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { Analytics } from "@/components/analytics";
import { Toaster } from "sonner";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-[radial-gradient(circle_at_top,_rgba(15,23,42,0.04),_transparent_35%),linear-gradient(180deg,_#f8fafc_0%,_#ffffff_24%,_#f8fafc_100%)] text-slate-950 font-sans">
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
        <Toaster position="bottom-right" richColors />
        <Analytics />
      </body>
    </html>
  );
}
