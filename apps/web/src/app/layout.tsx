import type { Metadata } from "next";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ModuleVisibilityProvider } from "@/components/ModuleVisibilityProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "TranslatoX — Find the words",
  description: "Translate phrases and follow a foreground conversation transcript in English, Norwegian, and Finnish.",
  applicationName: "TranslatoX",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="northern">
      <body><ThemeProvider><ModuleVisibilityProvider>{children}</ModuleVisibilityProvider></ThemeProvider></body>
    </html>
  );
}
