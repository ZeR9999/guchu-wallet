import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatYuan, type ChartPoint } from "@/lib/ledger/model";

export function FlowChart({ points }: { points: ChartPoint[] }) {
  const reduce =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const step = points.length > 20 ? 6 : points.length > 12 ? 3 : 0;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={points} barGap={2} barCategoryGap="28%" margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
        <XAxis
          dataKey="label"
          interval={step}
          axisLine={false}
          tickLine={false}
          tick={{ fill: "var(--color-muted)", fontSize: 12 }}
        />
        <YAxis hide domain={[0, "auto"]} />
        <Tooltip
          cursor={{ fill: "var(--color-wash)" }}
          formatter={(value, name) => [formatYuan(Math.round(Number(value) * 100)), String(name ?? "")]}
          labelFormatter={(_label, payload) => {
            const row = payload?.[0]?.payload as ChartPoint | undefined;
            return row?.full ?? "";
          }}
          contentStyle={{
            background: "var(--color-sheet)",
            border: "1px solid var(--color-line)",
            borderRadius: 0,
            color: "var(--color-ink)",
            fontSize: "0.875rem",
          }}
        />
        <Bar dataKey="income" name="收入" fill="var(--color-income)" radius={[0, 0, 0, 0]} maxBarSize={18} isAnimationActive={!reduce} />
        <Bar dataKey="expense" name="支出" fill="var(--color-expense)" radius={[0, 0, 0, 0]} maxBarSize={18} isAnimationActive={!reduce} />
      </BarChart>
    </ResponsiveContainer>
  );
}
