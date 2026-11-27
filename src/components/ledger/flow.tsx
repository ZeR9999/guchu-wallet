import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { useActions } from "@/components/ledger/actions";
import { Button } from "@/components/ledger/ui";
import { cn } from "@/lib/cn";
import {
  categoryLabel,
  dayHeading,
  formatYuan,
  iso,
  ledgerOpen,
  parseDay,
  sumKind,
  today,
  txsInPeriod,
  type Kind,
} from "@/lib/ledger/model";
import { useLedger } from "@/lib/ledger/store";

type Filter = "all" | Kind;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "income", label: "收入" },
  { id: "expense", label: "支出" },
];

export function Flow() {
  const txs = useLedger((state) => state.txs);
  const anchor = useLedger((state) => state.anchor);
  const grain = useLedger((state) => state.grain);
  const { openTx } = useActions();
  const [filter, setFilter] = useState<Filter>("all");
  const anchorDate = parseDay(anchor || iso(today()));
  const period = txsInPeriod(txs, anchorDate, grain);
  const visible = filter === "all" ? period : period.filter((tx) => tx.kind === filter);
  const income = sumKind(period, "income");
  const expense = sumKind(period, "expense");
  const open = ledgerOpen();
  const groups = groupByDate(visible);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <Button variant="ghost" className="text-income" disabled={!open} onClick={() => openTx("income")}>
          记收入
        </Button>
        <Button variant="ghost" className="text-expense" disabled={!open} onClick={() => openTx("expense")}>
          记支出
        </Button>
      </div>

      <p className="text-sm text-muted">
        收入 {formatYuan(income)} · 支出 {formatYuan(expense)} · {period.length} 笔
      </p>

      <div className="grid grid-cols-3 rounded-xl bg-wash p-1" role="tablist" aria-label="筛选">
        {FILTERS.map((item) => {
          const selected = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={cn("h-10 text-sm", selected ? "bg-ink font-medium text-sheet" : "text-muted")}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="space-y-2 py-6">
          <p className="text-base font-medium">{period.length === 0 ? "这段时间没有收支" : "没有这类记录"}</p>
          <p className="text-sm text-muted">
            收入和支出都记在具体的一天上。可以从今天一直记到 2027 年 12 月 31 日。
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.date}>
              <h2 className="text-xs text-muted">{dayHeading(group.date)}</h2>
              <ul className="mt-1 divide-y divide-line border-b border-line">
                {group.items.map((tx) => (
                  <li key={tx.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 py-3 text-left"
                      onClick={() => openTx(tx.kind, tx.id)}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {tx.note || categoryLabel(tx.category)}
                        </span>
                        {tx.note ? (
                          <span className="block truncate text-xs text-muted">{categoryLabel(tx.category)}</span>
                        ) : null}
                      </span>
                      <span
                        className={cn(
                          "shrink-0 text-sm font-medium tabular-nums",
                          tx.kind === "income" ? "text-income" : "text-expense",
                        )}
                      >
                        {formatYuan(tx.kind === "income" ? tx.amount : -tx.amount, { sign: true })}
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-faint" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function groupByDate(txs: ReturnType<typeof txsInPeriod>) {
  const groups: { date: string; items: typeof txs }[] = [];
  for (const tx of txs) {
    const last = groups[groups.length - 1];
    if (!last || last.date !== tx.date) groups.push({ date: tx.date, items: [tx] });
    else last.items.push(tx);
  }
  return groups;
}
