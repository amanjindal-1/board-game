import Link from "next/link";
import type { ReactNode } from "react";
import "./style.css";

export const metadata = {
  title: "Sideboard | Games with friends",
  description: "Private rooms for live board games.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="border-b border-line">
          <nav
            aria-label="Main navigation"
            className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5"
          >
            <Link
              href="/"
              className="flex items-center gap-2 text-lg font-bold tracking-tight"
            >
              <span
                aria-hidden="true"
                className="grid size-7 place-items-center rounded-md bg-accent text-on-accent"
              >
                ⊞
              </span>
              Sideboard
            </Link>
            <Link
              href="/"
              className="text-sm font-semibold text-muted hover:text-ink"
            >
              Games
            </Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
