import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PREDICTORS, type PredictorKey } from "@/lib/analysis/dataset";
import { strengthWord, type LabResult } from "@/lib/analysis/lab";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useState } from "react";
import { Notice, Panel, PanelTitle, Section } from "./primitives";
import { num, shortLabel } from "./format";
import { TOOLTIP_WRAPPER, tooltipContent } from "./ChartTooltip";

const BAR_CHART_H = 288;
const BAR_TIP_H = 92;
const AXIS = { fill: "var(--muted-foreground)", fontSize: 11 };
export function CorrelationSection({
  result,
  onScatterChange,
}: {
  result: LabResult;
  onScatterChange: (key: PredictorKey) => void;
}) {
  const reduced = useReducedMotion();
  // Bar tooltip sits in the rows above or below the hovered bar so it never covers that bar or its label.
  const [barTipY, setBarTipY] = useState<number | null>(null);
  const anim = { isAnimationActive: !reduced, animationDuration: 500 };
  const bars = result.outcomeCorrelations
    .map((c) => ({ name: shortLabel(c.key, c.label), full: c.label, r: c.r ?? 0, defined: c.r !== null }))
    .sort((a, b) => b.r - a.r);
  const sc = result.scatter;
  const linePts = sc.line
    ? [
        { x: sc.xMin, y: sc.line.intercept + sc.line.slope * sc.xMin },
        { x: sc.xMax, y: sc.line.intercept + sc.line.slope * sc.xMax },
      ]
    : [];

  return (
    <Section
      id="correlation"
      eyebrow="Step 1 · Association"
      title="Pearson correlation with delivery performance"
      description="Pearson's r measures the strength and direction of a linear association between two variables, from −1 to +1. It ignores the other predictors and says nothing about cause."
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
        <Panel live>
          <PanelTitle hint="Selected predictors, sorted by r. Teal = positive, coral = negative.">
            r with delivery performance
          </PanelTitle>
          {bars.length === 0 ? (
            <Notice>No predictors are selected. Select at least one predictor in the control panel.</Notice>
          ) : (
            <div className="h-72" role="img" aria-label={`Bar chart of Pearson correlations: ${bars.map((b) => `${b.full} ${b.defined ? num(b.r) : "undefined"}`).join(", ")}.`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={bars}
                  layout="vertical"
                  margin={{ top: 4, right: 40, bottom: 4, left: 8 }}
                  onMouseMove={(st) => setBarTipY(st.activeCoordinate?.y ?? null)}
                  onMouseLeave={() => setBarTipY(null)}
                >
                  <CartesianGrid horizontal={false} stroke="var(--grid-line)" />
                  <XAxis type="number" domain={[-1, 1]} ticks={[-1, -0.5, 0, 0.5, 1]} tick={AXIS} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={92} tick={AXIS} axisLine={false} tickLine={false} />
                  <ReferenceLine x={0} stroke="var(--muted-foreground)" strokeOpacity={0.5} />
                  <Tooltip
                    cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                    offset={18}
                    {...(barTipY !== null ? { position: { x: 104, y: barTipY < BAR_CHART_H / 2 ? barTipY + 16 : barTipY - 16 - BAR_TIP_H } } : {})}
                    wrapperStyle={TOOLTIP_WRAPPER}
                    isAnimationActive={!reduced}
                    content={tooltipContent<(typeof bars)[number]>((b) => ({
                      title: b.full,
                      rows: [{ label: "Pearson r", value: b.defined ? num(b.r, 3) : "undefined", swatch: b.r >= 0 ? "var(--positive)" : "var(--negative)" }],
                      note: b.defined ? `${strengthWord(b.r)} ${b.r >= 0 ? "positive" : "negative"} association` : "Constant predictor: r is undefined",
                    }))}
                  />
                  <Bar dataKey="r" radius={[3, 3, 3, 3]} barSize={14} {...anim}>
                    {bars.map((b) => (
                      <Cell key={b.name} fill={b.r >= 0 ? "var(--positive)" : "var(--negative)"} />
                    ))}
                    <LabelList dataKey="r" position="right" formatter={(v: number) => num(v)} style={{ fill: "var(--foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {bars.some((b) => !b.defined) ? (
            <p className="mt-2 text-xs text-muted-foreground">A constant predictor has no defined correlation and is shown at 0.</p>
          ) : null}
        </Panel>

        <Panel live>
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-foreground">Scatterplot</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                r = <span className="font-mono text-foreground">{num(sc.r)}</span>
                {sc.r !== null ? ` (${strengthWord(sc.r)} by common convention)` : ""} · line = simple least-squares fit
              </p>
            </div>
            <div className="w-48">
              <Label htmlFor="scatter-select" className="sr-only">
                Predictor on the x-axis
              </Label>
              <Select value={sc.key} onValueChange={(v) => onScatterChange(v as PredictorKey)}>
                <SelectTrigger id="scatter-select" aria-label="Predictor on the x-axis">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PREDICTORS.map((p) => (
                    <SelectItem key={p.key} value={p.key}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="h-72" role="img" aria-label={`Scatterplot of delivery performance against ${sc.label.toLowerCase()} for ${sc.points.length} synthetic rows, Pearson r ${num(sc.r)}.`}>
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 4, right: 12, bottom: 18, left: 0 }}>
                <CartesianGrid stroke="var(--grid-line)" />
                <XAxis
                  type="number"
                  dataKey="x"
                  domain={["auto", "auto"]}
                  tick={AXIS}
                  axisLine={false}
                  tickLine={false}
                  label={{ value: `${sc.label} (${sc.unit})`, position: "insideBottom", offset: -10, fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  domain={["auto", "auto"]}
                  width={44}
                  tick={AXIS}
                  axisLine={false}
                  tickLine={false}
                  label={{ value: "Delivery perf.", angle: -90, position: "insideLeft", offset: 12, fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3", strokeOpacity: 0.6 }}
                  offset={18}
                  wrapperStyle={TOOLTIP_WRAPPER}
                  isAnimationActive={!reduced}
                  content={tooltipContent<{ x: number; y: number }>((p) => ({
                    title: "Synthetic order",
                    rows: [
                      { label: `${sc.label} (${sc.unit})`, value: num(p.x, 2), swatch: "var(--chart-1)" },
                      { label: "Delivery performance", value: num(p.y, 2) },
                    ],
                  }))}
                />
                <ZAxis range={[22, 22]} />
                <Scatter data={sc.points} fill="var(--chart-1)" fillOpacity={0.55} shape="circle" {...anim} />
                {linePts.length ? (
                  <Scatter
                    data={linePts}
                    line={{ stroke: "var(--primary)", strokeWidth: 2 }}
                    shape={() => <g />}
                    legendType="none"
                    isAnimationActive={false}
                    tooltipType="none"
                  />
                ) : null}
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </Section>
  );
}
