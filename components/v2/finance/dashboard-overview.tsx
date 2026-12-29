"use client"

import * as React from "react"

import type { DashboardMetrics } from "@/lib/v2/dashboard-metrics"
import type { CategoryTotal } from "@/lib/v2/category-slices"
import { formatCurrency } from "@/lib/v2/tokens"
import { useIsDesktop } from "@/hooks/use-media-query"

import { BalancePanel } from "@/components/v2/finance/balance-panel"
import { MetricCard } from "@/components/v2/finance/metric-card"
import { CategoryBars } from "@/components/v2/charts/category-bars"
import { CategoryPieChart } from "@/components/v2/charts/category-pie-chart"
import { LazyMount } from "@/components/v2/charts/lazy-mount"

const DRILLDOWN_ROWS = 8

export type DashboardOverviewProps = {
  metrics: DashboardMetrics
  /** Current user name, used to filter the "Você por categoria" drilldowns. */
  currentUser: string
  effectiveFilters: { start?: string; end?: string }
  daysInPeriod: number
  /** Controles de período mostrados junto do gráfico no celular. */
  periodControls?: React.ReactNode
}

/**
 * Top-half of any dashboard: saldo + evolução, métricas do período e gastos por
 * categoria. Pure presentation — feed it the computed metrics.
 */
export function DashboardOverview({
  metrics,
  currentUser,
  effectiveFilters,
  daysInPeriod,
  periodControls,
}: DashboardOverviewProps) {
  const isDesktop = useIsDesktop()
  const { periodStats, topCategory } = metrics
  const { totalSpend, mySpend, transactionCount } = periodStats
  const percentOfTotal = (value: number) =>
    totalSpend > 0 ? `${Math.round((value / totalSpend) * 100)}% do total` : "Sem gastos no período"

  const drilldown = (category: string, onlyMine: boolean): CategoryTotal[] =>
    metrics.filteredTransactions
      .filter(
        (t) =>
          (!onlyMine || t.paid_by === currentUser) &&
          (t.category?.trim() || "Sem categoria") === category
      )
      .sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0))
      .slice(0, DRILLDOWN_ROWS)
      .map((t) => ({
        category: t.description?.trim() || "Sem descrição",
        total: t.amount ?? 0,
        date: t.date,
        who: onlyMine ? undefined : t.paid_by,
      }))

  return (
    <>
      <div className="grid gap-3 md:gap-4 xl:grid-cols-[1.7fr_1fr]">
        <BalancePanel
          metrics={metrics}
          currentUser={currentUser}
          startDate={effectiveFilters.start}
          endDate={effectiveFilters.end}
          periodControls={periodControls}
        />
        <section
          aria-label="Métricas do período"
          className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border"
        >
          <MetricCard
            label="Gastos no período"
            value={totalSpend}
            hint={`${transactionCount} ${transactionCount === 1 ? "transação" : "transações"}`}
          />
          <MetricCard label="Você pagou" value={mySpend} hint={percentOfTotal(mySpend)} />
          <MetricCard
            label="Média diária"
            value={daysInPeriod > 0 ? totalSpend / daysInPeriod : 0}
            hint={`Em ${daysInPeriod} ${daysInPeriod === 1 ? "dia" : "dias"}`}
          />
          <MetricCard
            label="Maior categoria"
            text={topCategory?.category ?? "—"}
            hint={
              topCategory
                ? `${formatCurrency(topCategory.total)} · ${percentOfTotal(topCategory.total)}`
                : "Sem gastos no período"
            }
          />
        </section>
      </div>

      {isDesktop ? (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <LazyMount minHeight={260}>
            <CategoryPieChart
              title="Você por categoria"
              description="Gastos pagos por você no período"
              data={metrics.categoryTotals}
              drilldownFor={(category) => drilldown(category, true)}
            />
          </LazyMount>
          <LazyMount minHeight={260}>
            <CategoryPieChart
              title="Grupo por categoria"
              description="Todas as transações em que você está envolvido"
              data={metrics.globalCategoryTotals}
              drilldownFor={(category) => drilldown(category, false)}
            />
          </LazyMount>
        </section>
      ) : (
        <CategoryBars
          views={[
            {
              id: "mine",
              label: "Você",
              data: metrics.categoryTotals,
              drilldownFor: (category) => drilldown(category, true),
            },
            {
              id: "group",
              label: "Grupo",
              data: metrics.globalCategoryTotals,
              drilldownFor: (category) => drilldown(category, false),
            },
          ]}
        />
      )}
    </>
  )
}
