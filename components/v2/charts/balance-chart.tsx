"use client"

import * as React from "react"
import { format, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { Currency } from "@/components/v2/finance/currency"
import { ChartTooltip } from "@/components/v2/charts/chart-tooltip"
import { useIsDesktop } from "@/hooks/use-media-query"
import { cn } from "@/components/v2/primitives/utils"
import type { DailyDelta } from "@/lib/v2/dashboard-metrics"

export type BalancePoint = { date: string; balance: number }

type BalanceChartProps = {
  points: BalancePoint[]
  /** Per-day signed transaction deltas shown in hover tooltip. */
  dailyBreakdown?: Record<string, DailyDelta[]>
  className?: string
}

const formatAxisLabel = (value: number) => {
  const abs = Math.abs(value)
  const sign = value < 0 ? "−" : ""
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1).replace(/\.0$/, "")}k`
  return `${sign}${abs.toFixed(0)}`
}

/** Recorta a série no período; período sem pontos mantém a série inteira. */
export function sliceBalanceSeries(
  series: BalancePoint[],
  startDate?: string,
  endDate?: string
): BalancePoint[] {
  const sorted = [...series].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  const sliced = sorted.filter(
    (p) => (!startDate || p.date >= startDate) && (!endDate || p.date <= endDate)
  )
  return sliced.length > 0 ? sliced : sorted
}

/** Só o gráfico: valor atual e variação ficam no `BalancePanel`. */
export function BalanceChart({ points, dailyBreakdown, className }: BalanceChartProps) {
  const isDesktop = useIsDesktop()

  if (points.length === 0) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground",
          className
        )}
      >
        Sem dados para o período selecionado
      </div>
    )
  }

  return (
    <div className={cn("w-full", className)}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={points}
          margin={{ top: 6, right: 8, bottom: 0, left: isDesktop ? 0 : 8 }}
        >
          <defs>
            <linearGradient id="v2-balance-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.25} />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="hsl(var(--border))"
            strokeDasharray="3 3"
            opacity={0.5}
          />
          <XAxis
            dataKey="date"
            tickFormatter={(date: string) => {
              try {
                return format(parseISO(date), "dd/MM/yy")
              } catch {
                return date
              }
            }}
            stroke="hsl(var(--muted-foreground))"
            fontSize={10}
            tickLine={false}
            axisLine={false}
            minTickGap={28}
            dy={6}
          />
          <YAxis
            tickFormatter={formatAxisLabel}
            stroke="hsl(var(--muted-foreground))"
            fontSize={10}
            tickLine={false}
            axisLine={false}
            width={40}
            tickCount={4}
            hide={!isDesktop}
            // Sem eixo visível, arredondar o domínio só desperdiçaria altura.
            domain={isDesktop ? undefined : [(min) => Math.min(0, min), (max) => Math.max(0, max)]}
          />
          <ReferenceLine y={0} stroke="hsl(var(--border))" strokeWidth={1} />
          <Tooltip
            cursor={{ stroke: "hsl(var(--border))", strokeWidth: 1 }}
            allowEscapeViewBox={{ x: isDesktop, y: true }}
            wrapperStyle={{ zIndex: 50 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const p = payload[0].payload as {
                date: string
                balance: number
              }
              const deltas = dailyBreakdown?.[p.date] ?? []
              return (
                <ChartTooltip
                  title={format(parseISO(p.date), "dd 'de' MMM, yyyy", { locale: ptBR })}
                  className="min-w-[200px] max-w-[280px]"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[11px] text-muted-foreground">
                      Saldo do dia
                    </span>
                    <Currency
                      value={p.balance}
                      signed
                      className="font-medium"
                    />
                  </div>

                  {deltas.length > 0 && (
                    <div className="mt-2.5 border-t border-border/60 pt-2">
                      <div className="mb-1.5 text-[9.5px] font-medium uppercase tracking-wider text-muted-foreground">
                        Transações ({deltas.length})
                      </div>
                      <ul className="flex flex-col gap-1 text-[11px]">
                        {deltas.slice(0, 6).map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <span
                              className="truncate text-muted-foreground"
                              title={item.description}
                            >
                              {item.description}
                            </span>
                            <Currency
                              value={item.delta}
                              signed
                              className="shrink-0 text-[11px]"
                            />
                          </li>
                        ))}
                        {deltas.length > 6 && (
                          <li className="pt-0.5 text-[10px] text-muted-foreground">
                            + {deltas.length - 6}{" "}
                            {deltas.length - 6 === 1
                              ? "outra transação"
                              : "outras transações"}
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </ChartTooltip>
              )
            }}
          />
          <Area
            type="monotone"
            dataKey="balance"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            fill="url(#v2-balance-gradient)"
            dot={false}
            activeDot={{
              r: 4,
              fill: "hsl(var(--primary))",
              stroke: "hsl(var(--background))",
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
