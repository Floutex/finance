import { NextRequest, NextResponse } from "next/server"

const BACKGROUND = "#0f0f10"

export function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("t")?.trim()

  return NextResponse.json(
    {
      id: "/",
      name: "Zera",
      short_name: "Zera",
      description: "Divisão e acerto de despesas compartilhadas",
      lang: "pt-BR",
      start_url: token ? `/?k=${encodeURIComponent(token)}` : "/",
      scope: "/",
      display: "standalone",
      orientation: "portrait",
      background_color: BACKGROUND,
      theme_color: BACKGROUND,
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
        {
          src: "/icons/icon-maskable-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
      shortcuts: [
        { name: "Nova transação", url: "/dashboard?acao=create" },
        { name: "Ler recibo", url: "/dashboard?acao=receipt" },
        { name: "Adicionar com IA", url: "/dashboard?acao=quick" },
      ],
    },
    {
      headers: {
        "Content-Type": "application/manifest+json",
        "Cache-Control": "private, no-cache",
      },
    }
  )
}
