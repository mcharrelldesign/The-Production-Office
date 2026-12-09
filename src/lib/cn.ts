/** Join class names, skipping falsy values. Components keep overrides additive: layout only. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
