import type { ReactNode } from "react";
import { Label } from "@/components/ui";

export function SystemSection({
  id,
  number,
  title,
  intro,
  children,
}: {
  id: string;
  number: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-24 border-t border-line py-64">
      <div className="flex flex-col gap-8">
        <Label>{number}</Label>
        <h2 id={`${id}-title`} className="text-title font-medium">
          {title}
        </h2>
        {intro && <div className="max-w-reading text-body text-ink-body">{intro}</div>}
      </div>
      {children}
    </section>
  );
}

export function Specimen({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-12">
      <Label>{name}</Label>
      <div className="flex flex-wrap items-center gap-12">{children}</div>
    </div>
  );
}
