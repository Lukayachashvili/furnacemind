import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FurnaceMind — Closed-Loop Furnace & Energy Copilot",
  description:
    "Software-only metallurgical soft-sensor and 12-furnace energy orchestrator for ferroalloy smelters.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
