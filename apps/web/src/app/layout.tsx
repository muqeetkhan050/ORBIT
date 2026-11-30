import { Archivo_Black, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

// next/font downloads the fonts at build time and serves them from our own site
// (no request to Google from the user's browser). Each one sets a CSS variable
// that globals.css uses: display = big headings, body = everything else, mono = numbers/labels.
const display = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-display-face" });
const body = Space_Grotesk({ subsets: ["latin"], variable: "--font-body" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-face" });

export const metadata = {
  title: "ORBIT",
  description: "Your AI productivity workspace",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) add attributes to <body>
          before React loads, which would otherwise log a harmless mismatch warning. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
