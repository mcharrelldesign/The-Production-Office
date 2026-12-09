import type { ReactNode } from "react";
import { Label } from "@/components/ui";

/** Standard page heading: functional descriptor, branded name, optional intro and actions. */
export function PageHeader({
  descriptor,
  title,
  intro,
  actions,
}: {
  descriptor: string;
  title: string;
  intro?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-24 border-b border-line pb-24 desktop:flex-row desktop:items-end desktop:justify-between">
      <div className="flex flex-col gap-8">
        <Label>{descriptor}</Label>
        <h1 className="text-page">{title}</h1>
        {intro && <div className="max-w-reading text-body text-ink-body">{intro}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-12">{actions}</div>}
    </div>
  );
}
