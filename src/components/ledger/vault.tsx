import { ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { useActions } from "@/components/ledger/actions";
import { Button } from "@/components/ledger/ui";
import { assetTotal, categoryLabel, formatYuan, iso, parseDay, periodBounds, today } from "@/lib/ledger/model";
import { useLedger } from "@/lib/ledger/store";

export function Vault() {
  const assets = useLedger((state) => state.assets);
  const anchor = useLedger((state) => state.anchor);
  const grain = useLedger((state) => state.grain);
  const { openAsset } = useActions();
  const sorted = assets.slice().sort((a, b) => b.value - a.value || b.createdAt - a.createdAt);
  const total = assetTotal(assets);
  const { start, end } = periodBounds(parseDay(anchor || iso(today())), grain);
  const from = iso(start);
  const to = iso(end);
  const acquiredNow = assets.filter((asset) => asset.acquiredOn >= from && asset.acquiredOn <= to).length;

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-sm text-muted">资产包估值</h2>
        <p className="text-hero mt-1">{formatYuan(total)}</p>
        <p className="mt-2 text-sm text-muted">
          {assets.length} 件物品
          {acquiredNow > 0 ? ` · 本期购入 ${acquiredNow} 件` : ""}
        </p>
      </section>

      {sorted.length === 0 ? (
        <div className="space-y-3">
          <p className="text-base font-medium">资产包还是空的</p>
          <p className="text-sm text-muted">
            把手表、首饰、数码、收藏或其他贵重物品放进来。估值会计入净资产，不会自动记成一笔支出。
          </p>
          <Button onClick={() => openAsset()}>添加物品</Button>
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {sorted.map((asset) => (
            <li key={asset.id}>
              <button
                type="button"
                className="flex w-full items-center gap-3 py-3 text-left"
                onClick={() => openAsset(asset.id)}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{asset.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {categoryLabel(asset.category)} · {format(parseDay(asset.acquiredOn), "yyyy.M.d")}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-medium tabular-nums">{formatYuan(asset.value)}</span>
                <ChevronRight className="size-4 shrink-0 text-faint" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
