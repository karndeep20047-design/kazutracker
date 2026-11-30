import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "StockFlow — Inventory Transfers",
  description:
    "Clean macOS-style stock-in and transfer counting with live sub-notes, automatic cloud saving, adaptive graph/sheet/list views, and Excel/CSV export.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#161618" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased overflow-x-hidden">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <div className="min-h-[100dvh]">{children}</div>
        <Toaster
          position="bottom-right"
          toastOptions={{
            classNames: {
              toast:
                "mac-sheet !rounded-xl !text-[13px] !font-medium !text-[var(--ink)] !border-[var(--hairline-strong)]",
              title: "!text-[var(--ink)] !font-medium",
              description: "!text-[var(--ink-secondary)]",
              actionButton:
                "!bg-[var(--accent)] !text-white !font-semibold !text-xs !rounded-lg !px-3 !h-7 hover:!brightness-110 !transition-all",
              cancelButton:
                "!bg-[var(--surface-hover)] !text-[var(--ink)] !font-medium !text-xs !rounded-lg !px-2.5 !h-7",
            },
          }}
        />
      </body>
    </html>
  );
}
