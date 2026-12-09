"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { isCurrentSection, type OfficeNavItem } from "@/lib/navigation";

type Props = {
  items: readonly OfficeNavItem[];
  /** Fixed current section, for previews. Otherwise read from the URL. */
  currentHref?: string;
  /** Render inert spans instead of links (layout previews). */
  preview?: boolean;
};

function useCurrent(currentHref?: string) {
  const pathname = usePathname();
  return (href: string) => (currentHref ? currentHref === href : isCurrentSection(pathname, href));
}

export function SidebarNav({ items, currentHref, preview = false }: Props) {
  const isCurrent = useCurrent(currentHref);
  return (
    <nav aria-label="Primary" className="flex-1 px-12">
      <ul className="flex flex-col gap-4">
        {items.map((item) => {
          const current = isCurrent(item.href);
          return (
            <li key={item.href}>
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
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Bottom tab bar below the desktop breakpoint. Hidden when there's only one place to go. */
export function TabBarNav({ items, currentHref, preview = false }: Props) {
  const isCurrent = useCurrent(currentHref);
  if (items.length < 2) return null;
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 border-t border-line bg-ground pb-[env(safe-area-inset-bottom)] desktop:hidden"
    >
      <ul className="grid auto-cols-fr grid-flow-col">
        {items.map((item) => {
          const current = isCurrent(item.href);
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
