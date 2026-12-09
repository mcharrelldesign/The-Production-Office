import { Suspense } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { Skeleton } from "@/components/ui";
import { AccountPanel } from "./account-panel";

/**
 * The owner's workspace. The shell is static and prerenders; the account panel reads the
 * session, so it streams in behind <Suspense>. Each page re-checks with requireOwner().
 */
export default function OfficeLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      account={
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>
          <AccountPanel />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
