import Link from "next/link";
import { AppTitle } from "@/components/shell/app-title";
import { Label } from "@/components/ui";

/**
 * Temporary holding page. Slice 1 replaces this with the authenticated shell and The Office.
 */
export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col justify-between gap-64 px-16 py-40 tablet:px-40">
      <AppTitle size="lg" />
      <div className="flex max-w-reading flex-col gap-16">
        <Label>Under construction · Slice 0</Label>
        <p className="text-reading text-ink-body">Nothing works here yet. The visual system is ready for review.</p>
        {process.env.NODE_ENV === "development" && (
          <Link href="/system" className="font-mono text-label uppercase text-ink hover:text-ink-body">
            Open the visual system →
          </Link>
        )}
      </div>
      <p className="font-mono text-label uppercase text-ink-meta">
        Human-led. Artificially staffed. Questionably supervised.
      </p>
    </main>
  );
}
