import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "404 - Page Not Found | SVGDO",
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="bg-bg-base text-primary font-sans antialiased">
        <main className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-bg-base text-primary">
          <div className="text-6xl font-black tracking-tight text-orange mb-4">404</div>
          <h1 className="text-2xl sm:text-[28px] font-semibold text-primary tracking-[-0.025em] mb-2">
            Page Not Found / 页面不存�?          </h1>
          <p className="text-secondary max-w-sm mx-auto mb-7 text-[14px] leading-relaxed">
            The page may have moved or been removed.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/en"
              prefetch={false}
              className="emil-press inline-flex items-center gap-1.5 px-5 py-2.5 bg-orange hover:bg-orange-hover text-white text-[14px] font-medium rounded-full transition-colors duration-150"
            >
              <ChevronLeft size={16} />
              Back to Home
            </Link>
            <Link
              href="/zh"
              prefetch={false}
              className="emil-press inline-flex items-center px-5 py-2.5 bg-bg-subtle hover:bg-bg-muted text-primary text-[14px] font-medium rounded-full transition-colors duration-150"
            >
              返回中文首页
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
