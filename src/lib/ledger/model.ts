import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { zhCN } from "date-fns/locale";

export type Kind = "income" | "expense";
export type Grain = "day" | "week" | "month";
export type Tab = "overview" | "flow" | "vault";

export type Tx = {
  id: string;
  kind: Kind;
  amount: number;
  category: string;
  note: string;
  date: string;
  createdAt: number;
};

export type Asset = {
  id: string;
  name: string;
  category: string;
  value: number;
  acquiredOn: string;
  note: string;
  createdAt: number;
};

export type Category = { id: string; label: string };

export const INCOME_CATEGORIES: Category[] = [
  { id: "salary", label: "工资" },
  { id: "bonus", label: "奖金" },
  { id: "side", label: "兼职" },
  { id: "invest", label: "理财" },
  { id: "gift", label: "红包" },
  { id: "refund", label: "报销" },
  { id: "other-in", label: "其他" },
];

export const EXPENSE_CATEGORIES: Category[] = [
  { id: "food", label: "餐饮" },
  { id: "transit", label: "交通" },
  { id: "home", label: "居住" },
  { id: "shop", label: "购物" },
  { id: "fun", label: "娱乐" },
  { id: "health", label: "医疗" },
  { id: "study", label: "学习" },
  { id: "comm", label: "通讯" },
  { id: "other-out", label: "其他" },
];

export const ASSET_CATEGORIES: Category[] = [
  { id: "watch", label: "腕表" },
  { id: "jewelry", label: "首饰" },
  { id: "digital", label: "数码" },
  { id: "collect", label: "收藏" },
  { id: "instrument", label: "乐器" },
  { id: "bag", label: "箱包" },
  { id: "vehicle", label: "车辆" },
  { id: "property", label: "房产" },
  { id: "other-asset", label: "其他" },
];

const CATEGORY_LABELS = new Map(
  [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES, ...ASSET_CATEGORIES].map((item) => [
    item.id,
    item.label,
  ]),
);

export const RANGE_END_ISO = "2027-12-31";
export const ASSET_DATE_MIN = "1980-01-01";

export function today(): Date {
  return startOfDay(new Date());
}

export function rangeEnd(): Date {
  return startOfDay(new Date(2027, 11, 31));
}

export function iso(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function parseDay(value: string): Date {
  return startOfDay(parseISO(value));
}

export function inLedgerRange(date: Date): boolean {
  const day = startOfDay(date);
  return day >= today() && day <= rangeEnd();
}

export function clampAnchor(date: Date): Date {
  const day = startOfDay(date);
  const min = today();
  const max = rangeEnd();
  if (day < min) return min;
  if (day > max) return max;
  return day;
}

export function ledgerOpen(): boolean {
  return today() <= rangeEnd();
}

export type Bounds = { start: Date; end: Date };

export function periodBounds(anchor: Date, grain: Grain): Bounds {
  const day = startOfDay(anchor);
  if (grain === "day") return { start: day, end: day };
  if (grain === "week") {
    return {
      start: startOfWeek(day, { weekStartsOn: 1 }),
      end: startOfDay(endOfWeek(day, { weekStartsOn: 1 })),
    };
  }
  return {
    start: startOfMonth(day),
    end: startOfDay(endOfMonth(day)),
  };
}

export function shiftAnchor(anchor: Date, grain: Grain, dir: -1 | 1): Date | null {
  const next =
    grain === "day" ? addDays(anchor, dir) : grain === "week" ? addWeeks(anchor, dir) : addMonths(anchor, dir);
  const { start, end } = periodBounds(next, grain);
  if (end < today() || start > rangeEnd()) return null;
  return clampAnchor(next);
}

export function periodLabel(anchor: Date, grain: Grain): string {
  if (grain === "day") return format(anchor, "yyyy年M月d日 EEE", { locale: zhCN });
  if (grain === "month") return format(anchor, "yyyy年M月", { locale: zhCN });
  const { start, end } = periodBounds(anchor, "week");
  if (start.getFullYear() !== end.getFullYear()) {
    return `${format(start, "yyyy年M月d日", { locale: zhCN })} – ${format(end, "yyyy年M月d日", { locale: zhCN })}`;
  }
  return `${format(start, "M月d日", { locale: zhCN })} – ${format(end, "M月d日", { locale: zhCN })}`;
}

export function dayHeading(value: string): string {
  const date = parseDay(value);
  const now = today();
  const body = format(date, "M月d日 EEE", { locale: zhCN });
  if (isSameDay(date, now)) return `今天 · ${body}`;
  if (date > now) return `未到 · ${body}`;
  return body;
}

export function dayAria(date: Date): string {
  const label = format(date, "yyyy年M月d日 EEE", { locale: zhCN });
  if (startOfDay(date) < today()) return `${label}，早于今天`;
  if (startOfDay(date) > rangeEnd()) return `${label}，晚于 2027 年 12 月 31 日`;
  if (isSameDay(date, today())) return `${label}，今天`;
  return label;
}

export function monthMatrix(anchor: Date): Array<Date | null> {
  const start = startOfMonth(anchor);
  const days = eachDayOfInterval({ start, end: endOfMonth(anchor) });
  const lead = (start.getDay() + 6) % 7;
  return [...Array.from({ length: lead }, () => null), ...days];
}

export function weekDays(anchor: Date): Date[] {
  const { start, end } = periodBounds(anchor, "week");
  return eachDayOfInterval({ start, end });
}

export function categoryLabel(id: string): string {
  return CATEGORY_LABELS.get(id) ?? "其他";
}

export function categoriesFor(kind: Kind): Category[] {
  return kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export function formatYuan(cents: number, opts?: { sign?: boolean }): string {
  const negative = cents < 0;
  const abs = Math.abs(Math.trunc(cents));
  const yuan = `${Math.floor(abs / 100).toLocaleString("zh-CN")}.${String(abs % 100).padStart(2, "0")}`;
  const body = `¥${yuan}`;
  if (opts?.sign) {
    if (cents > 0) return `+${body}`;
    if (cents < 0) return `−${body}`;
    return body;
  }
  return negative ? `−${body}` : body;
}

export function centsToInput(cents: number): string {
  const abs = Math.abs(Math.trunc(cents));
  const yuan = Math.floor(abs / 100);
  const frac = abs % 100;
  if (frac === 0) return String(yuan);
  return `${yuan}.${String(frac).padStart(2, "0")}`;
}

export function parseYuan(raw: string, allowZero = false): number | null {
  const cleaned = raw.replace(/[¥,\s]/g, "").trim();
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, "0").slice(0, 2));
  if (!Number.isInteger(cents)) return null;
  if (cents > 99_999_999_99) return null;
  if (cents === 0 && !allowZero) return null;
  return cents;
}

export function sumKind(txs: Tx[], kind: Kind): number {
  return txs.reduce((total, tx) => total + (tx.kind === kind ? tx.amount : 0), 0);
}

export function cashPosition(openingCash: number, txs: Tx[]): number {
  return txs.reduce(
    (total, tx) => total + (tx.kind === "income" ? tx.amount : -tx.amount),
    openingCash,
  );
}

export function assetTotal(assets: Asset[]): number {
  return assets.reduce((total, asset) => total + asset.value, 0);
}

export function txsInPeriod(txs: Tx[], anchor: Date, grain: Grain): Tx[] {
  const { start, end } = periodBounds(anchor, grain);
  const from = iso(start);
  const to = iso(end);
  return txs
    .filter((tx) => tx.date >= from && tx.date <= to)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

export type DayTotal = { income: number; expense: number };

export function totalsByDate(txs: Tx[]): Map<string, DayTotal> {
  const map = new Map<string, DayTotal>();
  for (const tx of txs) {
    const current = map.get(tx.date) ?? { income: 0, expense: 0 };
    current[tx.kind] += tx.amount;
    map.set(tx.date, current);
  }
  return map;
}

export type ChartPoint = { label: string; full: string; income: number; expense: number };

export function chartPoints(txs: Tx[], anchor: Date, grain: Grain): ChartPoint[] {
  if (grain === "day") return [];
  const { start, end } = periodBounds(anchor, grain);
  return eachDayOfInterval({ start, end })
    .filter((day) => inLedgerRange(day))
    .map((day) => {
      const key = iso(day);
      const bucket = txs.filter((tx) => tx.date === key);
      return {
        label: format(day, grain === "week" ? "EEE" : "d", { locale: zhCN }),
        full: format(day, "M月d日 EEE", { locale: zhCN }),
        income: sumKind(bucket, "income") / 100,
        expense: sumKind(bucket, "expense") / 100,
      };
    });
}

export type CategoryTotal = { id: string; label: string; amount: number; pct: number };

export function categoryTotals(txs: Tx[], kind: Kind): CategoryTotal[] {
  const rows = new Map<string, number>();
  for (const tx of txs) {
    if (tx.kind !== kind) continue;
    rows.set(tx.category, (rows.get(tx.category) ?? 0) + tx.amount);
  }
  const list = [...rows.entries()]
    .map(([id, amount]) => ({ id, label: categoryLabel(id), amount }))
    .sort((a, b) => b.amount - a.amount);
  const max = list[0]?.amount ?? 0;
  return list.map((row) => ({ ...row, pct: max > 0 ? Math.max(8, Math.round((row.amount / max) * 100)) : 0 }));
}

export function toneClass(cents: number): string {
  if (cents > 0) return "text-income";
  if (cents < 0) return "text-expense";
  return "text-ink";
}

export function isTx(value: unknown): value is Tx {
  if (!value || typeof value !== "object") return false;
  const tx = value as Tx;
  return (
    typeof tx.id === "string" &&
    (tx.kind === "income" || tx.kind === "expense") &&
    Number.isInteger(tx.amount) &&
    tx.amount > 0 &&
    typeof tx.category === "string" &&
    typeof tx.note === "string" &&
    isIsoDate(tx.date) &&
    Number.isInteger(tx.createdAt)
  );
}

export function isAsset(value: unknown): value is Asset {
  if (!value || typeof value !== "object") return false;
  const asset = value as Asset;
  return (
    typeof asset.id === "string" &&
    typeof asset.name === "string" &&
    typeof asset.category === "string" &&
    Number.isInteger(asset.value) &&
    asset.value > 0 &&
    isIsoDate(asset.acquiredOn) &&
    typeof asset.note === "string" &&
    Number.isInteger(asset.createdAt)
  );
}
