import { Suspense, lazy } from "react";
import { useActions } from "@/components/ledger/actions";
import { Calendar } from "@/components/ledger/calendar";
import { Button } from "@/components/ledger/ui";
import {
  assetTotal,
  cashPosition,
  categoryLabel,
  categoryTotals,
  chartPoints,
  formatYuan,
  iso,
  ledgerOpen,
  parseDay,
  periodLabel,
  sumKind,
  today,
  toneClass,
  totalsByDate,
  txsInPeriod,
  type CategoryTotal,
} from "@/lib/ledger/model";
import { useLedger } from "@/lib/ledger/store";
import { cn } from "@/lib/cn";

const FlowChart = lazy(() => import("@/components/ledger/flow-chart").then((mod) => ({ default: mod.FlowChart })));

export function Overview() {
  const txs = useLedger((state) => state.txs);
  const assets = useLedger((state) => state.assets);
  const openingCash = useLedger((state) => state.openingCash);
  const grain = useLedger((state) => state.grain);
  const anchor = useLedger((state) => state.anchor);
  const setAnchor = useLedger((state) => state.setAnchor);
  const setGrain = useLedger((state) => state.setGrain);
  const setTab = useLedger((state) => state.setTab);
  const { openTx, openAsset, openCash } = useActions();

  const anchorDate = parseDay(anchor || iso(today()));
  const period = txsInPeriod(txs, anchorDate, grain);
  const income = sumKind(period, "income");
  const expense = sumKind(period, "expense");
  const netPeriod = income - expense;
  const cash = cashPosition(openingCash, txs);
  const things = assetTotal(assets);
  const net = cash + things;
  const marks = new Set(
    [...totalsByDate(txs).entries()].filter(([, total]) => total.income + total.expense > 0).map(([date]) => date),
  );
  const points = chartPoints(txs, anchorDate, grain);
  const chartLive = points.some((point) => point.income > 0 || point.expense > 0);
  const incomeRows = categoryTotals(period, "income");
  const expenseRows = categoryTotals(period, "expense");
  const recent = period.slice(0, 4);
  const previewAssets = assets.slice().sort((a, b) => b.value - a.value).slice(0, 3);
  const open = ledgerOpen();

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-sm text-muted">净资产</h2>
        <p className="text-hero mt-1">{formatYuan(net)}</p>
        <p className="mt-2 text-sm text-muted">
          现金 {formatYuan(cash)} · 物品 {formatYuan(things)}
        </p>
        <button type="button" className="mt-2 text-sm text-muted" onClick={openCash}>
          起始现金 {formatYuan(openingCash)}
        </button>
      </section>

      <section className="rounded-3xl border border-line bg-sheet p-4">
        <h2 className="text-sm text-muted">{periodLabel(anchorDate, grain)}</h2>
        <p className={cn("mt-2 font-display text-3xl font-medium tabular-nums", toneClass(netPeriod))}>
          {formatYuan(netPeriod, { sign: true })}
        </p>
        <p className="text-xs text-muted">本期结余</p>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
          <div>
            <p className="text-xs text-muted">收入</p>
            <p className="text-lg font-medium text-income tabular-nums">{formatYuan(income)}</p>
          </div>
          <div>
            <p className="text-xs text-muted">支出</p>
            <p className="text-lg font-medium text-expense tabular-nums">{formatYuan(expense)}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="ghost" className="text-income" disabled={!open} onClick={() => openTx("income")}>
          记收入
        </Button>
        <Button variant="ghost" className="text-expense" disabled={!open} onClick={() => openTx("expense")}>
          记支出
        </Button>
      </div>

      <section className="rounded-3xl border border-line bg-sheet p-4">
        <h2 className="mb-3 text-sm font-medium">{grain === "month" ? "这个月" : "这一周"}</h2>
        <Calendar
          grain={grain === "month" ? "month" : "week"}
          anchor={anchorDate}
          marks={marks}
          onPick={(value) => {
            setAnchor(value);
            if (grain === "month") setGrain("day");
          }}
        />
        {grain === "month" ? <p className="mt-3 text-xs text-muted">点选一天，查看当日</p> : null}
      </section>

      {grain === "day" && (incomeRows.length > 0 || expenseRows.length > 0) ? (
        <section className="rounded-3xl border border-line bg-sheet p-4">
          <h2 className="text-sm font-medium">当日分类</h2>
          <div className="mt-4 space-y-5">
            {incomeRows.length > 0 ? (
              <Meters title="收入" tone="income" rows={incomeRows} max={Math.max(income, expense)} />
            ) : null}
            {expenseRows.length > 0 ? (
              <Meters title="支出" tone="expense" rows={expenseRows} max={Math.max(income, expense)} />
            ) : null}
          </div>
        </section>
      ) : null}

      {chartLive ? (
        <section className="rounded-3xl border border-line bg-sheet p-4">
          <h2 className="text-sm font-medium">每日分布</h2>
          <div className="mt-3 h-44 min-w-0">
            <Suspense fallback={<div className="h-full" />}>
              <FlowChart points={points} />
            </Suspense>
          </div>
          <p className="mt-2 flex gap-4 text-xs">
            <span className="text-income">收入</span>
            <span className="text-expense">支出</span>
          </p>
        </section>
      ) : null}

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-sm font-medium">近期收支</h2>
          {recent.length > 0 ? (
            <button type="button" className="text-sm text-muted" onClick={() => setTab("flow")}>
              全部
            </button>
          ) : null}
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-muted">这段时间还没有记下收入或支出。</p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {recent.map((tx) => (
              <li key={tx.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 py-3 text-left"
                  onClick={() => openTx(tx.kind, tx.id)}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {tx.note || categoryLabel(tx.category)}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {tx.note ? categoryLabel(tx.category) : tx.date.slice(5).replace("-", "月") + "日"}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-sm font-medium tabular-nums",
                      tx.kind === "income" ? "text-income" : "text-expense",
                    )}
                  >
                    {formatYuan(tx.kind === "income" ? tx.amount : -tx.amount, { sign: true })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-sm font-medium">资产包</h2>
          {previewAssets.length > 0 ? (
            <button type="button" className="text-sm text-muted" onClick={() => setTab("vault")}>
              全部
            </button>
          ) : null}
        </div>
        {previewAssets.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-muted">还没有放入贵重物品。估值只计入净资产，不会记成支出。</p>
            <Button variant="ghost" onClick={() => openAsset()}>
              添加物品
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {previewAssets.map((asset) => (
              <li key={asset.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 py-3 text-left"
                  onClick={() => openAsset(asset.id)}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{asset.name}</span>
                    <span className="block text-xs text-muted">{categoryLabel(asset.category)}</span>
                  </span>
                  <span className="shrink-0 text-sm font-medium tabular-nums">{formatYuan(asset.value)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-faint">账本只存在这台设备上。清除浏览器数据后，记录会一起消失。</p>
    </div>
  );
}

function Meters({
  title,
  tone,
  rows,
  max,
}: {
  title: string;
  tone: "income" | "expense";
  rows: CategoryTotal[];
  max: number;
}) {
  return (
    <div>
      <h3 className="mb-3 text-xs text-muted">{title}</h3>
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span>{row.label}</span>
              <span className="tabular-nums">{formatYuan(row.amount)}</span>
            </div>
            <div className="h-1.5 overflow-hidden bg-wash">
              <div
                className={cn("h-full", tone === "income" ? "bg-income" : "bg-expense")}
                style={{ width: `${Math.max(4, Math.round((row.amount / max) * 100))}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
