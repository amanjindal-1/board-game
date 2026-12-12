import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/raleway";
import "./style.css";
import { ThemeToggle } from "./theme-toggle";

export const metadata = {
  title: "Sideboard | Games with friends",
  description: "Private rooms for live board games.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try {
          if (localStorage.getItem("sideboard-theme") === "dark") {
            document.documentElement.dataset.theme = "dark";
          }
        } catch {}`,
          }}
        />
      </head>
      <body className="flex min-h-dvh flex-col">
        <header className="border-b border-line">
          <nav
            aria-label="Main navigation"
            className="flex h-16 items-center justify-between px-5"
          >
            <Link
              href="/"
              className="flex items-center gap-2 font-display text-lg font-bold tracking-tight"
            >
              <span
                aria-hidden="true"
                className="grid size-7 place-items-center rounded-md bg-accent text-on-accent"
              >
                ⊞
              </span>
              Sideboard
            </Link>
            <div className="flex items-center gap-3 sm:gap-5">
              <Link
                href="/"
                className="text-sm font-semibold text-muted hover:text-ink"
              >
                Games
              </Link>
              <ThemeToggle />
            </div>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
