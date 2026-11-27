import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  iso,
  parseDay,
  periodLabel,
  shiftAnchor,
  today,
  type Grain,
} from "@/lib/ledger/model";
import { useLedger } from "@/lib/ledger/store";
import { IconButton } from "@/components/ledger/ui";

const GRAINS: { id: Grain; label: string }[] = [
  { id: "day", label: "日" },
  { id: "week", label: "周" },
  { id: "month", label: "月" },
];

export function DateBar() {
  const grain = useLedger((state) => state.grain);
  const anchor = useLedger((state) => state.anchor);
  const setGrain = useLedger((state) => state.setGrain);
  const setAnchor = useLedger((state) => state.setAnchor);
  const anchorDate = parseDay(anchor || iso(today()));
  const previous = shiftAnchor(anchorDate, grain, -1);
  const next = shiftAnchor(anchorDate, grain, 1);
  const showToday = iso(anchorDate) !== iso(today());

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 rounded-xl bg-wash p-1" role="tablist" aria-label="日期粒度">
        {GRAINS.map((item) => {
          const selected = grain === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={cn(
                "h-10 rounded-lg text-sm",
                selected ? "bg-ink font-medium text-sheet" : "text-muted",
              )}
              onClick={() => setGrain(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1">
        <IconButton
          label="上一段"
          disabled={!previous}
          onClick={() => previous && setAnchor(iso(previous))}
        >
          <ChevronLeft className="size-5" />
        </IconButton>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-base font-medium" aria-live="polite">
            {periodLabel(anchorDate, grain)}
          </p>
          {showToday ? (
            <button
              type="button"
              className="text-xs text-muted"
              onClick={() => setAnchor(iso(today()))}
            >
              回到今天
            </button>
          ) : (
            <p className="text-xs text-muted">今天</p>
          )}
        </div>
        <IconButton label="下一段" disabled={!next} onClick={() => next && setAnchor(iso(next))}>
          <ChevronRight className="size-5" />
        </IconButton>
      </div>
    </div>
  );
}
