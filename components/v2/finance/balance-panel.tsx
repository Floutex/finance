"use client"

import * as React from "react"

import { BalanceChart, sliceBalanceSeries } from "@/components/v2/charts/balance-chart"
import { Currency } from "@/components/v2/finance/currency"
import { cn } from "@/components/v2/primitives/utils"
import { balanceHolder } from "@/lib/proportional-split"
import type { DashboardMetrics } from "@/lib/v2/dashboard-metrics"

const MAX_DEBTS = 3

type BalancePanelProps = {
  metrics: DashboardMetrics
  currentUser: string
  startDate?: string
  endDate?: string
  /** Controles de período abaixo do gráfico (só no celular). */
  periodControls?: React.ReactNode
}

/** Saldo, com quem acertar e a evolução, num bloco só. */
export function BalancePanel({
  metrics,
  currentUser,
  startDate,
  endDate,
  periodControls,
}: BalancePanelProps) {
  const { totalBalance, myDebts, chartSeries, dailyBreakdown } = metrics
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

  const me = balanceHolder(currentUser)
  const debts = [...myDebts].sort((a, b) => b.amount - a.amount)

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

      {debts.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {debts.slice(0, MAX_DEBTS).map((d) => (
            <li key={`${d.from}-${d.to}`}>
              {d.from === me ? `Pagar a ${d.to}` : `Receber de ${d.from}`}{" "}
              <Currency value={d.amount} className="font-medium text-foreground" />
            </li>
          ))}
          {debts.length > MAX_DEBTS && <li>+{debts.length - MAX_DEBTS} pessoas</li>}
        </ul>
      )}

      <BalanceChart
        points={points}
        dailyBreakdown={dailyBreakdown}
        className="h-28 md:h-40"
      />

      {periodControls}
    </section>
  )
}
