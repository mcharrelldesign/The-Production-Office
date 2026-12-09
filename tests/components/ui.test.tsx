import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, Status, Tag, TextField } from "@/components/ui";
import { ConceptCard } from "@/components/concepts/concept-card";

describe("Button", () => {
  it("defaults to type=button so it never submits a form by accident", () => {
    render(<Button>Marinate</Button>);
    expect(screen.getByRole("button", { name: "Marinate" })).toHaveAttribute("type", "button");
  });

  it("announces a running state and blocks repeat clicks", async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Generating
      </Button>,
    );
    const button = screen.getByRole("button", { name: /Generating/ });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("TextField", () => {
  it("associates its label, and points at the hint", () => {
    render(<TextField label="Link" hint="Optional" />);
    const input = screen.getByLabelText("Link");
    expect(input).toHaveAccessibleDescription("Optional");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("marks errors as invalid and describes them, replacing the hint", () => {
    render(<TextField label="Link" hint="Optional" error="Include https://." />);
    const input = screen.getByLabelText("Link");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Include https://.");
    expect(screen.queryByText("Optional")).not.toBeInTheDocument();
  });
});

describe("Status", () => {
  it("always carries a word, never colour alone", () => {
    render(<Status tone="attention">Awaiting decision</Status>);
    expect(screen.getByText("Awaiting decision")).toBeVisible();
  });
});

describe("Tag", () => {
  it("exposes a labelled remove control only when removable", async () => {
    const onRemove = vi.fn();
    const { rerender } = render(<Tag>touring</Tag>);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    rerender(
      <Tag onRemove={onRemove} removeLabel="Remove tag: touring">
        touring
      </Tag>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Remove tag: touring" }));
    expect(onRemove).toHaveBeenCalledOnce();
  });
});

describe("ConceptCard", () => {
  const base = {
    nature: "fictional_concept" as const,
    outputs: ["instagram_post" as const, "product" as const],
    format: "carousel" as const,
    state: "proposed" as const,
    title: "AS ADVANCED",
    hook: "Top notes of confirmed parking.",
    premise: "A luxury candle campaign.",
    whyItMatters: "The gap is universal.",
    visualDirection: "Black glass vessel.",
    claimFlags: [],
    sourceRefs: ["IDEA·c41d"],
  };

  it("works without a series, for concepts that aren't social posts", () => {
    render(<ConceptCard concept={base} />);
    expect(screen.getAllByText("Fictional concept").length).toBeGreaterThan(0);
    expect(screen.getByText("Instagram · Carousel")).toBeInTheDocument();
    expect(screen.getByText("Plugin, template or product")).toBeInTheDocument();
  });

  it("surfaces claims that need verification", () => {
    render(
      <ConceptCard
        concept={{
          ...base,
          series: "nobody_asked",
          claimFlags: [{ claim: "Quotes advance language", reason: "Keep it generic." }],
        }}
      />,
    );
    expect(screen.getByText("NOBODY ASKED FOR THIS.")).toBeInTheDocument();
    expect(screen.getByText(/Needs verification · 1/)).toBeInTheDocument();
    expect(screen.getByText("Quotes advance language")).toBeInTheDocument();
  });

  it("labels mock output", () => {
    render(<ConceptCard concept={{ ...base, mock: true }} />);
    expect(screen.getByText("Mock")).toBeInTheDocument();
  });
});
