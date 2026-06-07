import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Email Triage Agent",
  description: "AI-powered inbox triage",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
