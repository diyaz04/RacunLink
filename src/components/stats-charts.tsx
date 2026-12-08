"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const AXIS = { fill: "#8b98a5", fontSize: 11 };
const TOOLTIP = {
  contentStyle: { background: "#121821", border: "1px solid #1f2a37", borderRadius: 12, color: "#e6edf3" },
  labelStyle: { color: "#8b98a5", marginBottom: 4 },
  cursor: { fill: "rgba(163, 230, 53, 0.06)" },
};

export type SourcePoint = { key: "fb" | "wa" | "direct"; label: string; total: number };
const SOURCE_COLOR = { fb: "#1877f2", wa: "#25d366", direct: "#8b98a5" } as const;

export function SourceBarChart({ data }: { data: SourcePoint[] }) {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 400, height: 192 }}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="label" tick={AXIS} axisLine={false} tickLine={false} width={72} />
          <Tooltip {...TOOLTIP} formatter={(v) => [v, "Klik"]} />
          <Bar dataKey="total" radius={[0, 8, 8, 0]} barSize={28}>
            {data.map((d) => (
              <Cell key={d.key} fill={SOURCE_COLOR[d.key]} />
            ))}
            <LabelList dataKey="total" position="right" fill="#e6edf3" fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export type HourPoint = { hour: number; total: number };
const pad = (h: number) => String(h).padStart(2, "0");

export function HourlyBarChart({ data, bestHour }: { data: HourPoint[]; bestHour: number | null }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 224 }}>
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -20 }}>
          <CartesianGrid stroke="#1f2a37" vertical={false} />
          <XAxis
            dataKey="hour"
            tickFormatter={(h: number) => pad(h)}
            tick={AXIS}
            axisLine={{ stroke: "#1f2a37" }}
            tickLine={false}
            interval={2}
          />
          <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} width={44} />
          <Tooltip
            {...TOOLTIP}
            labelFormatter={(h) => `${pad(Number(h))}.00–${pad((Number(h) + 1) % 24)}.00 WIB`}
            formatter={(v) => [v, "Klik"]}
          />
          <Bar dataKey="total" radius={[4, 4, 0, 0]}>
            {data.map((d) => (
              <Cell key={d.hour} fill={d.hour === bestHour ? "#a3e635" : "#2b3a4a"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
