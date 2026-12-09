import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { OFFICE_NAV, type OfficeNavItem } from "@/lib/navigation";
import { AppTitle } from "./app-title";

/**
 * The quiet container. Desktop (≥1024): fixed sidebar + work area.
 * Below 1024: a slim top bar with the title, plus a bottom tab bar within thumb reach.
 *
 * `preview` renders inert links. Used by /system before the routes exist.
 */
export function AppShell({
  currentHref,
  footer,
  preview = false,
  children,
}: {
  currentHref: string;
  footer?: ReactNode;
  preview?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col desktop:flex-row">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-sidebar shrink-0 flex-col border-r border-line desktop:flex">
        <div className="px-24 pt-24 pb-40">
          <AppTitle />
        </div>
        <nav aria-label="Primary" className="flex-1 px-12">
          <ul className="flex flex-col gap-4">
            {OFFICE_NAV.map((item) => (
              <li key={item.href}>
                <NavLink item={item} current={item.href === currentHref} preview={preview} />
              </li>
            ))}
          </ul>
        </nav>
        {footer && <div className="border-t border-line px-24 py-16">{footer}</div>}
      </aside>

      {/* Mobile / tablet top bar */}
      <header className="flex items-center justify-between border-b border-line px-16 py-16 desktop:hidden">
        <AppTitle />
      </header>

      <main id="main" className="min-w-0 flex-1 pb-64 desktop:pb-0">
        {children}
      </main>

      {/* Mobile / tablet tab bar */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 border-t border-line bg-ground pb-[env(safe-area-inset-bottom)] desktop:hidden"
      >
        <ul className="grid grid-cols-5">
          {OFFICE_NAV.map((item) => {
            const current = item.href === currentHref;
            return (
              <li key={item.href}>
                <ShellLink
                  href={item.href}
                  preview={preview}
                  current={current}
                  className={cn(
                    "flex h-64 flex-col items-center justify-center gap-4 px-4 text-center text-meta",
                    current ? "text-ink" : "text-ink-meta hover:text-ink-body",
                  )}
                >
                  <span aria-hidden="true" className={cn("h-px w-16", current ? "bg-ink" : "bg-transparent")} />
                  <span>{item.short}</span>
                </ShellLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function NavLink({ item, current, preview }: { item: OfficeNavItem; current: boolean; preview: boolean }) {
  return (
    <ShellLink
      href={item.href}
      preview={preview}
      current={current}
      className={cn(
        "flex flex-col gap-4 rounded-control px-12 py-8",
        "transition-colors duration-(--motion-fast) ease-soft",
        current ? "bg-hover text-ink" : "text-ink-body hover:bg-hover hover:text-ink",
      )}
    >
      <span className="text-control font-medium">{item.label}</span>
      <span className="font-mono text-label uppercase text-ink-meta">{item.descriptor}</span>
    </ShellLink>
  );
}

function ShellLink({
  href,
  preview,
  current,
  className,
  children,
}: {
  href: string;
  preview: boolean;
  current: boolean;
  className: string;
  children: ReactNode;
}) {
  if (preview) {
    return (
      <span className={className} aria-current={current ? "page" : undefined}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={className} aria-current={current ? "page" : undefined}>
      {children}
    </Link>
  );
}
