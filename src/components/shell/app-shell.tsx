import { Suspense, type ReactNode } from "react";
import { READY_NAV, type OfficeNavItem } from "@/lib/navigation";
import { AppTitle } from "./app-title";
import { SidebarNav, SidebarNavFallback, TabBarNav, TabBarNavFallback } from "./nav-links";

/**
 * The quiet container. Desktop (≥1024): fixed sidebar + work area.
 * Below 1024: a slim top bar (title + account) and a bottom tab bar within thumb reach.
 * Static by design. Anything session-dependent comes in through `account`, wrapped in
 * <Suspense> by the caller, so the shell prerenders and streams instantly.
 */
export function AppShell({
  account,
  items = READY_NAV,
  currentHref,
  preview = false,
  children,
}: {
  account?: ReactNode;
  items?: readonly OfficeNavItem[];
  currentHref?: string;
  preview?: boolean;
  children: ReactNode;
}) {
  const hasTabBar = items.length > 1;
  return (
    <div className="flex min-h-dvh flex-col desktop:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-8 focus:left-8 focus:z-10 focus:rounded-control focus:bg-ink focus:px-12 focus:py-8 focus:text-control focus:text-inverse"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh w-sidebar shrink-0 flex-col border-r border-line desktop:flex">
        <div className="px-24 pt-24 pb-40">
          <AppTitle />
        </div>
        <Suspense fallback={<SidebarNavFallback items={items} />}>
          <SidebarNav items={items} currentHref={currentHref} preview={preview} />
        </Suspense>
        {account && <div className="border-t border-line px-24 py-16">{account}</div>}
      </aside>

      <header className="flex items-start justify-between gap-16 border-b border-line px-16 py-16 desktop:hidden">
        <AppTitle />
        {account && <div className="shrink-0">{account}</div>}
      </header>

      <main id="main" tabIndex={-1} className={hasTabBar ? "min-w-0 flex-1 pb-64 desktop:pb-0" : "min-w-0 flex-1"}>
        {children}
      </main>

      <Suspense fallback={<TabBarNavFallback items={items} />}>
        <TabBarNav items={items} currentHref={currentHref} preview={preview} />
      </Suspense>
    </div>
  );
}
