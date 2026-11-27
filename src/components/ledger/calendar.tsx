import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { cn } from "@/lib/cn";
import {
  dayAria,
  inLedgerRange,
  iso,
  monthMatrix,
  today,
  weekDays,
  type Grain,
} from "@/lib/ledger/model";

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

export function Calendar({
  grain,
  anchor,
  marks,
  onPick,
}: {
  grain: Grain;
  anchor: Date;
  marks: Set<string>;
  onPick: (value: string) => void;
}) {
  if (grain === "month") {
    const cells = monthMatrix(anchor);
    return (
      <div>
        <div className="mb-1 grid grid-cols-7 gap-1">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-1 text-center text-xs text-faint">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, index) =>
            day ? (
              <DayCell key={iso(day)} day={day} anchor={anchor} marks={marks} onPick={onPick} />
            ) : (
              <span key={`empty-${index}`} />
            ),
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-7 gap-1">
      {weekDays(anchor).map((day) => (
        <DayCell key={iso(day)} day={day} anchor={anchor} marks={marks} onPick={onPick} showWeekday />
      ))}
    </div>
  );
}

function DayCell({
  day,
  anchor,
  marks,
  onPick,
  showWeekday = false,
}: {
  day: Date;
  anchor: Date;
  marks: Set<string>;
  onPick: (value: string) => void;
  showWeekday?: boolean;
}) {
  const value = iso(day);
  const selected = value === iso(anchor);
  const enabled = inLedgerRange(day);
  const marked = marks.has(value);
  return (
    <button
      type="button"
      disabled={!enabled}
      aria-current={selected ? "date" : undefined}
      aria-label={dayAria(day)}
      onClick={() => onPick(value)}
      className={cn(
        "flex flex-col items-center justify-center rounded-lg tabular-nums",
        showWeekday ? "h-16" : "h-11",
        selected ? "bg-ink text-sheet" : "text-ink",
        !selected && enabled && value === iso(today()) && "border border-ink",
        !enabled && "text-faint",
      )}
    >
      {showWeekday ? (
        <span className={cn("text-xs", selected ? "text-sheet" : "text-muted")}>
          {format(day, "EEE", { locale: zhCN })}
        </span>
      ) : null}
      <span className="text-sm font-medium">{format(day, "d")}</span>
      <span
        className={cn("mt-0.5 size-1", marked ? (selected ? "bg-sheet" : "bg-ink") : "invisible")}
      />
    </button>
  );
}
