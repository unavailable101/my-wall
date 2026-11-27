import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "My Wall",
  description: "A shared wall for notes and photos.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-page text-foreground antialiased">
        <header className="border-b border-header-edge bg-header text-white">
          <div className="mx-auto flex min-h-[52px] w-full max-w-[940px] items-center px-3.5 sm:px-5">
            <Link href="/" className="inline-flex min-h-10 items-center text-[1.45rem] font-bold tracking-[-0.035em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">my wall</Link>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
