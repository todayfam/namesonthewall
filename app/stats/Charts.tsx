"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { YearStat, BranchStat, StateStat } from "@/lib/dcas/queries";

const AXIS = "#8a857d";
const BAR = "#c9bfa7";
const GRID = "#2a2724";

const TOOLTIP_STYLE = {
  contentStyle: {
    background: "#0e0d0c",
    border: "1px solid #2a2724",
    borderRadius: 2,
    color: "#e8e4dd",
    fontSize: 12,
  },
  cursor: { fill: "rgba(201, 191, 167, 0.08)" },
  labelStyle: { color: "#8a857d" },
};

export function YearChart({ data }: { data: YearStat[] }) {
  return (
    <div className="w-full h-[260px] sm:h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 8, left: 0 }}
        >
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="year"
            stroke={AXIS}
            tick={{ fontSize: 11, fill: AXIS }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
          />
          <YAxis
            stroke={AXIS}
            tick={{ fontSize: 11, fill: AXIS }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            width={48}
          />
          <Tooltip {...TOOLTIP_STYLE} />
          <Bar dataKey="deaths" fill={BAR} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BranchChart({ data }: { data: BranchStat[] }) {
  return (
    <div className="w-full h-[260px] sm:h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 16, bottom: 8, left: 80 }}
        >
          <CartesianGrid stroke={GRID} horizontal={false} />
          <XAxis
            type="number"
            stroke={AXIS}
            tick={{ fontSize: 11, fill: AXIS }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
          />
          <YAxis
            type="category"
            dataKey="branch"
            stroke={AXIS}
            tick={{ fontSize: 11, fill: AXIS }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            width={120}
          />
          <Tooltip {...TOOLTIP_STYLE} />
          <Bar dataKey="deaths" fill={BAR} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StateChart({ data }: { data: StateStat[] }) {
  const top = data.slice(0, 20).map((s) => ({
    state: s.stateCode,
    deaths: s.deaths,
  }));
  return (
    <div className="w-full h-[320px] sm:h-[380px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={top}
          margin={{ top: 8, right: 8, bottom: 24, left: 0 }}
        >
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="state"
            stroke={AXIS}
            tick={{ fontSize: 11, fill: AXIS }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            interval={0}
          />
          <YAxis
            stroke={AXIS}
            tick={{ fontSize: 11, fill: AXIS }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            width={48}
          />
          <Tooltip {...TOOLTIP_STYLE} />
          <Bar dataKey="deaths" fill={BAR} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
