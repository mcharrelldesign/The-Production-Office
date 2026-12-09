/**
 * Primary navigation: Milestone One destinations only.
 * Each branded name is paired with a functional descriptor (owner brief §05).
 * Add a destination only once it works; no placeholder sections.
 */
export const OFFICE_NAV = [
  { href: "/office", label: "The Office", descriptor: "Overview", short: "Office", key: "o" },
  { href: "/advance", label: "The Advance", descriptor: "Inbox", short: "Advance", key: "a" },
  { href: "/whiteboard", label: "The Whiteboard", descriptor: "Concepts", short: "Whiteboard", key: "w" },
  { href: "/back-burner", label: "The Back Burner", descriptor: "Marinating", short: "Back Burner", key: "b" },
  { href: "/rider", label: "The Rider", descriptor: "Brand knowledge", short: "Rider", key: "r" },
] as const;

export type OfficeNavItem = (typeof OFFICE_NAV)[number];
