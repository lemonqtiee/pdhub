import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin", "latin-ext"], axes: ["opsz"] });
const body = Figtree({ variable: "--font-body", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "Programmers' Den", template: "%s | Programmers' Den" },
  description: "Resources, officer schedules, deployment and finance for Programmers' Den.",
  icons: { icon: "/logo.png" },
};

export const viewport: Viewport = { themeColor: "#0E1511" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
