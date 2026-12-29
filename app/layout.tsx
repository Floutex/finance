import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import type { ReactNode } from "react"

import { ManifestLink } from "@/components/v2/layout/manifest-link"
import { ViewportVars } from "@/components/v2/layout/viewport-vars"
import { Toaster } from "@/components/v2/primitives/toaster"
import { TooltipProvider } from "@/components/v2/primitives/tooltip"
import "./globals.css"

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Zera",
  description: "Divisão e acerto de despesas compartilhadas",
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { title: "Zera", statusBarStyle: "black-translucent" },
  // O Next só emite a variante sem prefixo; iOS antigo depende desta.
  other: { "apple-mobile-web-app-capable": "yes" },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#0f0f10",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} font-sans`}
    >
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <ManifestLink />
        <ViewportVars />
        <TooltipProvider delayDuration={200}>
          {children}
          <Toaster />
        </TooltipProvider>
      </body>
    </html>
  )
}
