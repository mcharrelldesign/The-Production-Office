import { notFound } from "next/navigation";

/**
 * Internal visual-system reference. Available in development, or anywhere with
 * SHOW_SYSTEM_PAGES=true. Not part of the product navigation.
 */
export default function SystemLayout({ children }: LayoutProps<"/system">) {
  if (process.env.NODE_ENV !== "development" && process.env.SHOW_SYSTEM_PAGES !== "true") notFound();
  return children;
}
