"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type ChartPoint = { day: string; total: number; unique: number };

const dayFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const longFmt = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const toDate = (day: string) => new Date(`${day}T00:00:00Z`);

export function DailyClicksChart({ data }: { data: ChartPoint[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 256 }}>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid stroke="#1f2a37" vertical={false} />
          <XAxis
            dataKey="day"
            tickFormatter={(d: string) => dayFmt.format(toDate(d))}
            tick={{ fill: "#8b98a5", fontSize: 11 }}
            axisLine={{ stroke: "#1f2a37" }}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "#8b98a5", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip
            cursor={{ stroke: "#a3e635", strokeOpacity: 0.3 }}
            contentStyle={{ background: "#121821", border: "1px solid #1f2a37", borderRadius: 12, color: "#e6edf3" }}
            labelStyle={{ color: "#8b98a5", marginBottom: 4 }}
            labelFormatter={(d) => longFmt.format(toDate(String(d)))}
            formatter={(value, name) => [value, name === "total" ? "Klik" : "Klik unik"]}
          />
          <Line type="monotone" dataKey="total" stroke="#a3e635" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
          <Line
            type="monotone"
            dataKey="unique"
            stroke="#8b98a5"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
