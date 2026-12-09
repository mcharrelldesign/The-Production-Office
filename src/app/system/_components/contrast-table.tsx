"use client";

import { useEffect, useState } from "react";
import { CONTRAST_CONTRACT, evaluate, parseColor } from "@/lib/a11y/contrast";
import { cn } from "@/lib/cn";

type Row = { key: string; fg: string; bg: string; use: string; min: number; ratio: number; pass: boolean };

/** Reads the tokens as the browser resolves them, so this table is always the truth after a token edit. */
export function ContrastTable() {
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    const probe = document.createElement("span");
    document.body.appendChild(probe);
    const resolve = (token: string) => {
      probe.style.color = `var(--color-${token})`;
      return parseColor(getComputedStyle(probe).color);
    };
    const result = CONTRAST_CONTRACT.map((check) => {
      const { ratio, pass } = evaluate(check, resolve);
      const bg = check.under ? `${check.bg} / ${check.under}` : check.bg;
      return { key: `${check.fg}-${bg}`, fg: check.fg, bg, use: check.use, min: check.min, ratio, pass };
    });
    probe.remove();
    // Computed styles are only readable after mount, so this has to happen in an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRows(result);
  }, []);

  if (!rows) return <p className="font-mono text-meta text-ink-meta">Measuring…</p>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-body">
        <thead>
          <tr className="border-b border-line">
            {["Foreground", "Background", "Use", "Ratio", "Needs"].map((h) => (
              <th key={h} scope="col" className="py-8 pr-16 font-mono text-label font-normal uppercase text-ink-meta">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-line">
              <td className="py-8 pr-16 font-mono text-meta text-ink">{row.fg}</td>
              <td className="py-8 pr-16 font-mono text-meta text-ink-body">{row.bg}</td>
              <td className="py-8 pr-16 text-ink-body">{row.use}</td>
              <td
                className={cn(
                  "py-8 pr-16 font-mono text-meta tabular-nums",
                  row.pass ? "text-ink" : "text-attention-ink",
                )}
              >
                {row.ratio.toFixed(2)}:1 {row.pass ? "" : "✕"}
              </td>
              <td className="py-8 pr-16 font-mono text-meta text-ink-meta">{row.min}:1</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
