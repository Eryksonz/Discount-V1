"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from "recharts";
import { formatCurrency } from "@/lib/utils";

interface SnapshotInput {
  priceCents: number;
  originalPriceCents?: number;
  capturedAt: string;
}

interface PriceHistoryChartProps {
  snapshots: SnapshotInput[];
  currentPriceCents: number;
  originalPriceCents?: number;
  median90dCents: number;
  low90dCents: number;
  historyDays: number;
}

export function PriceHistoryChart({
  snapshots,
  currentPriceCents,
  originalPriceCents,
  median90dCents,
  low90dCents,
  historyDays,
}: PriceHistoryChartProps) {
  const baseSeries =
    snapshots.length > 0
      ? snapshots
      : [{ priceCents: currentPriceCents, originalPriceCents, capturedAt: new Date().toISOString() }];

  const nowIso = new Date().toISOString();
  const chartData = [
    ...baseSeries.map((s) => ({
      ts: new Date(s.capturedAt).getTime(),
      label: new Date(s.capturedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      price: s.priceCents / 100,
      brandListed: s.originalPriceCents ? s.originalPriceCents / 100 : undefined,
    })),
    {
      ts: Date.now(),
      label: "Now",
      price: currentPriceCents / 100,
      brandListed:
        originalPriceCents ?? baseSeries[baseSeries.length - 1]?.originalPriceCents
          ? (originalPriceCents ?? baseSeries[baseSeries.length - 1].originalPriceCents!) / 100
          : undefined,
      capturedAt: nowIso,
    },
  ];

  const latestListed = originalPriceCents ?? baseSeries[baseSeries.length - 1]?.originalPriceCents;
  const showListedRef = Boolean(latestListed && latestListed > currentPriceCents);

  const allValues = [
    ...chartData.map((d) => d.price),
    median90dCents / 100,
    low90dCents / 100,
    ...(showListedRef && latestListed ? [latestListed / 100] : []),
  ];
  const minVal = Math.max(0, Math.floor(Math.min(...allValues) * 0.85));
  const maxVal = Math.ceil(Math.max(...allValues) * 1.12);

  return (
    <section className="border-t border-[#E2E8F0] pt-6 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            Price History
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {historyDays < 21
              ? `${baseSeries.length} snapshot${baseSeries.length === 1 ? "" : "s"} recorded (${historyDays}/21 days). Verified 90-day badges unlock at Day 21.`
              : `Tracked across ${historyDays} days (${baseSeries.length} recorded snapshots).`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#1D4ED8] font-medium">
            <span className="h-0.5 w-4 bg-[#1D4ED8] inline-block" />
            Tracked Price
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#475569]">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-[#64748B] inline-block" />
            90d Median ({formatCurrency(median90dCents)})
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#0369A1]">
            <span className="h-0.5 w-4 border-t-2 border-dotted border-[#0284C7] inline-block" />
            90d Low ({formatCurrency(low90dCents)})
          </span>
          {showListedRef && latestListed && (
            <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
              <span className="h-0.5 w-4 border-t border-dashed border-[#CBD5E1] inline-block" />
              Brand-listed ({formatCurrency(latestListed)})
            </span>
          )}
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#64748B" }}
              stroke="#E2E8F0"
            />
            <YAxis
              domain={[minVal, maxVal]}
              tickFormatter={(v) => `$${v}`}
              tick={{ fontSize: 11, fill: "#64748B" }}
              stroke="#E2E8F0"
              width={56}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#2563EB",
                borderColor: "#1D4ED8",
                borderRadius: "8px",
                color: "#FFFFFF",
                fontSize: "12px",
              }}
              formatter={(value: unknown, name: unknown) => [
                `$${Number(value).toFixed(2)}`,
                name === "price" ? "Tracked Price" : "Brand-listed",
              ]}
            />
            {showListedRef && latestListed && (
              <ReferenceLine
                y={latestListed / 100}
                stroke="#CBD5E1"
                strokeDasharray="4 4"
                strokeWidth={1.25}
              />
            )}
            <ReferenceLine
              y={median90dCents / 100}
              stroke="#64748B"
              strokeDasharray="5 4"
              strokeWidth={1.5}
            />
            <ReferenceLine
              y={low90dCents / 100}
              stroke="#0284C7"
              strokeDasharray="2 3"
              strokeWidth={1.5}
            />
            <Line
              type="stepAfter"
              dataKey="price"
              stroke="#1D4ED8"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: "#1D4ED8", stroke: "#FFFFFF", strokeWidth: 1.5 }}
              activeDot={{ r: 5, fill: "#2563EB" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
