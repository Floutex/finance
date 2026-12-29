"use client"

import * as React from "react"

import { BalanceChart, sliceBalanceSeries } from "@/components/v2/charts/balance-chart"
import { Currency } from "@/components/v2/finance/currency"
import { cn } from "@/components/v2/primitives/utils"
import type { DashboardMetrics } from "@/lib/v2/dashboard-metrics"

type BalancePanelProps = {
  metrics: DashboardMetrics
  startDate?: string
  endDate?: string
  /** Controles de período abaixo do gráfico (só no celular). */
  periodControls?: React.ReactNode
}

/** Saldo e a evolução, num bloco só. Não mostra a quem se deve nem de quem se recebe. */
export function BalancePanel({
  metrics,
  startDate,
  endDate,
  periodControls,
}: BalancePanelProps) {
  const { totalBalance, chartSeries, dailyBreakdown } = metrics
  const points = React.useMemo(
    () => sliceBalanceSeries(chartSeries, startDate, endDate),
    [chartSeries, startDate, endDate]
  )
  const change =
    points.length > 1 ? points[points.length - 1].balance - points[0].balance : 0

  const status =
    totalBalance > 0.01
      ? { label: "A receber", className: "bg-success/15 text-success" }
      : totalBalance < -0.01
      ? { label: "A pagar", className: "bg-destructive/15 text-destructive" }
      : { label: "Tudo quitado", className: "bg-muted text-muted-foreground" }

  return (
    <section className="surface-2 flex min-w-0 flex-col gap-3 rounded-lg p-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <h2>Seu saldo</h2>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                status.className
              )}
            >
              {status.label}
            </span>
          </div>
          <Currency
            value={totalBalance}
            display
            signed
            animated
            className="mt-1 block text-4xl leading-none"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          <Currency value={change} signed className="font-medium" /> no período
        </p>
      </div>

      <BalanceChart
        points={points}
        dailyBreakdown={dailyBreakdown}
        className="h-28 md:h-40"
      />

      {periodControls}
    </section>
  )
}
