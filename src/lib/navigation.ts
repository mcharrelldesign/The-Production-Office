/**
 * Primary navigation for Milestone One.
 * Each branded name is paired with a functional descriptor (owner brief §05).
 * `ready` flips to true in the slice that makes a destination work. Navigation never
 * lists a section that doesn't exist yet.
 */
export const OFFICE_NAV = [
  { href: "/office", label: "The Office", descriptor: "Overview", short: "Office", key: "o", ready: true },
  { href: "/advance", label: "The Advance", descriptor: "Inbox", short: "Advance", key: "a", ready: false },
  { href: "/whiteboard", label: "The Whiteboard", descriptor: "Concepts", short: "Whiteboard", key: "w", ready: false },
  {
    href: "/back-burner",
    label: "The Back Burner",
    descriptor: "Marinating",
    short: "Back Burner",
    key: "b",
    ready: false,
  },
  { href: "/rider", label: "The Rider", descriptor: "Brand knowledge", short: "Rider", key: "r", ready: false },
  { href: "/crew", label: "The Crew", descriptor: "Members", short: "Crew", key: "c", ready: true },
] as const;

export type OfficeNavItem = (typeof OFFICE_NAV)[number];

export const READY_NAV: readonly OfficeNavItem[] = OFFICE_NAV.filter((item) => item.ready);

/** Is `pathname` inside the section at `href`? */
export function isCurrentSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
