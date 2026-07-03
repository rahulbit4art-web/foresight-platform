import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FirstSight — a first read on your idea",
  description:
    "Got a rough idea? See what the world already knows about it — and exactly what to ask 5 real people next.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
