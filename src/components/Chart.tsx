import React from "react";

interface TooltipEntry {
  name?: string | number;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
  payload?: { fill?: string; color?: string };
}

interface ChartTooltipProps {
  active?: boolean;
  label?: React.ReactNode;
  payload?: TooltipEntry[];
  formatter?: (value: any, ...rest: any[]) => React.ReactNode;
}

/** The value leads, the series is named beside its colour, and text never wears that colour. */
export const ChartTooltip: React.FC<ChartTooltipProps> = ({ active, label, payload, formatter }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="ink min-w-32 rounded-lg px-3 py-2 text-xs shadow-lg">
      {label !== undefined && label !== "" && <p className="mb-1 text-white/70">{label}</p>}
      <ul className="space-y-1">
        {payload.map((entry, i) => (
          <li key={`${entry.dataKey ?? entry.name}-${i}`} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full ring-1 ring-white/30"
              style={{ backgroundColor: entry.payload?.fill || entry.payload?.color || entry.color }}
            />
            {entry.name !== undefined && entry.name !== "value" && <span className="text-white/70">{entry.name}</span>}
            <span className="ml-auto pl-3 font-medium tabular-nums text-white">
              {formatter ? formatter(entry.value) : entry.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** Spread onto a Recharts <Tooltip>; pass `formatter` beside it for money. */
export const chartTooltip = {
  content: <ChartTooltip />,
  cursor: { fill: "rgb(18 20 28 / 0.04)", stroke: "rgb(18 20 28 / 0.12)" },
  isAnimationActive: false,
};

/** Spread onto a Recharts <Legend>. */
export const chartLegend = {
  iconType: "circle" as const,
  iconSize: 8,
  wrapperStyle: { fontSize: 12, paddingTop: 12 },
  formatter: (value: string) => <span className="px-1 text-xs text-slate-600">{value}</span>,
};
