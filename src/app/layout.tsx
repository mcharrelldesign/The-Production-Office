import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/styles/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "The Production Office",
    template: "%s · The Production Office",
  },
  description: "Human-led. Artificially staffed. Questionably supervised.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0E0E0F",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
