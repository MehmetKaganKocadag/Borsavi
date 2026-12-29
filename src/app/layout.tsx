import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: { default: "Borsavi", template: "%s | Borsavi" },
  description: "ABD hisselerini haberleri ve resmi bildirimleriyle takip et.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto w-full max-w-5xl px-4 py-4">
            <Link href="/" className="text-lg font-semibold text-accent">
              Borsavi
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-line">
          <p className="mx-auto w-full max-w-5xl px-4 py-4 text-sm text-muted">
            Bilgilendirme amaçlıdır, yatırım tavsiyesi değildir.
          </p>
        </footer>
      </body>
    </html>
  );
}
