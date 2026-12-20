"use client"

import { useEffect, useRef, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartSelect } from "@/components/chart-select"

export type AnalyticsDatum = { label: string } & Record<string, string | number>
export type AnalyticsSeries = { key: string; label: string; color?: string }
export type AnalyticsDataset = { id: string; label: string; unit?: string; centerLabel?: string; data: AnalyticsDatum[]; series: AnalyticsSeries[]; types?: Array<"bar" | "line" | "area" | "donut"> }

const palette = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]
const typeLabels = { bar: "Bar", line: "Line", area: "Area", donut: "Donut" }

export function InteractiveAnalyticsChart({ title, description, datasets, initialDataset, initialType }: { title: string; description?: string; datasets: AnalyticsDataset[]; initialDataset?: string; initialType?: "bar" | "line" | "area" | "donut" }) {
  const usable = datasets.filter((dataset) => dataset.data.length && dataset.series.length)
  const [datasetId, setDatasetId] = useState(initialDataset ?? usable[0]?.id ?? "")
  const dataset = usable.find((item) => item.id === datasetId) ?? usable[0]
  const allowedTypes = dataset?.types ?? (dataset?.series.length === 1 ? ["bar", "line", "area", "donut"] : ["bar", "line", "area"])
  const [chartType, setChartType] = useState<"bar" | "line" | "area" | "donut">(initialType ?? allowedTypes[0] ?? "bar")
  const plotRef = useRef<HTMLDivElement>(null)
  const [plotWidth, setPlotWidth] = useState(600)
  useEffect(() => {
    const element = plotRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setPlotWidth(Math.max(280, entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [chartType, dataset?.id])
  const plotHeight = 260
  const plotLeft = 44
  const plotRight = plotWidth - 18
  const plotTop = 14
  const plotBottom = 206
  const values = dataset?.data.map((row) => dataset.series.map((series) => Number(row[series.key]) || 0)) ?? []
  const maximum = Math.max(1, ...values.flat())
  const xAt = (index: number) => dataset && dataset.data.length > 1 ? plotLeft + index * ((plotRight - plotLeft) / (dataset.data.length - 1)) : plotWidth / 2
  const yAt = (value: number) => plotBottom - value / maximum * (plotBottom - plotTop)
  function arcPath(startAngle: number, endAngle: number, radius: number) {
    const point = (angle: number) => [110 + radius * Math.cos(angle), 110 + radius * Math.sin(angle)]
    const [sx, sy] = point(startAngle), [ex, ey] = point(endAngle)
    return `M ${sx} ${sy} A ${radius} ${radius} 0 ${endAngle - startAngle > Math.PI ? 1 : 0} 1 ${ex} ${ey}`
  }
  function selectDataset(nextId: string) {
    const next = usable.find((item) => item.id === nextId)
    setDatasetId(nextId)
    if (next && next.types && !next.types.includes(chartType)) setChartType(next.types[0] ?? "bar")
  }
  return <Card className="min-w-0">
    <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1"><CardTitle>{title}</CardTitle>{description && <CardDescription>{description}</CardDescription>}</div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {usable.length > 1 && <ChartSelect label={`${title} data`} value={dataset?.id ?? ""} onChange={selectDataset} options={usable.map((item) => ({ value: item.id, label: item.label }))} />}
        {allowedTypes.length > 1 && <ChartSelect label={`${title} chart type`} value={chartType} onChange={(value) => setChartType(value as typeof chartType)} options={allowedTypes.map((type) => ({ value: type, label: typeLabels[type] }))} />}
      </div>
    </CardHeader>
    <CardContent>
      {!dataset ? <div className="flex h-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">No recorded data to chart yet.</div> : <>
        {chartType === "donut" ? <div className="flex min-h-64 flex-wrap items-center justify-center gap-x-8 gap-y-3 py-2">
          <svg viewBox="0 0 220 220" className="h-52 w-52 max-w-full" role="img" aria-label={`${title}: ${dataset.data.map((item) => `${item.label} ${Number(item[dataset.series[0].key])}`).join(", ")}`}>
            {(() => { const total = values.reduce((sum, item) => sum + (item[0] ?? 0), 0); let angle = -Math.PI / 2; return dataset.data.map((item, index) => { const part = total ? (values[index][0] / total) * Math.PI * 2 : 0; const path = arcPath(angle, angle + part, 72); angle += part; return <path key={item.label} d={path} fill="none" stroke={palette[index % palette.length]} strokeWidth="26" strokeLinecap="butt"><title>{`${item.label}: ${values[index][0].toLocaleString()}`}</title></path> }) })()}
            <text x="110" y="106" textAnchor="middle" className="fill-foreground text-[25px] font-semibold">{values.reduce((sum, item) => sum + (item[0] ?? 0), 0).toLocaleString()}</text><text x="110" y="128" textAnchor="middle" className="fill-muted-foreground text-[12px]">{dataset.centerLabel ?? dataset.series[0]?.label ?? "Total"}</text>
          </svg>
          <ul className="grid min-w-40 gap-3 text-sm">{dataset.data.map((item, index) => <li key={item.label} className="flex items-center gap-2"><span className="size-2.5 shrink-0 rounded-full" style={{ background: palette[index % palette.length] }} /><span className="min-w-0 flex-1">{item.label}</span><span className="tabular-nums">{values[index][0]?.toLocaleString()}</span></li>)}</ul>
        </div> : <div ref={plotRef} className="h-[260px] min-w-0 w-full"><svg viewBox={`0 0 ${plotWidth} ${plotHeight}`} className="block h-full w-full" role="img" aria-label={`${title}: ${dataset.data.map((item, index) => `${item.label}: ${dataset.series.map((series, si) => `${series.label} ${values[index][si]}`).join(", ")}`).join("; ")}`}>
          {[0, 1, 2, 3, 4].map((step) => { const y = plotBottom - step * ((plotBottom - plotTop) / 4); const value = maximum * step / 4; return <g key={step}><line x1={plotLeft} x2={plotRight} y1={y} y2={y} stroke="var(--border)" strokeDasharray={step ? "3 3" : undefined} /><text x={plotLeft - 6} y={y + 4} textAnchor="end" className="fill-muted-foreground text-[11px]">{Math.round(value).toLocaleString()}</text></g> })}
          {chartType === "bar" && dataset.data.map((item, index) => dataset.series.map((series, si) => { const groupWidth = Math.min(56, (plotRight - plotLeft) / dataset.data.length * 0.7); const width = groupWidth / dataset.series.length; const height = values[index][si] / maximum * (plotBottom - plotTop); const x = xAt(index) - groupWidth / 2 + si * width; return <rect key={`${item.label}-${series.key}`} x={x} y={plotBottom - height} width={Math.max(2, width - 3)} height={height} rx="3" fill={series.color ?? palette[si % palette.length]}><title>{`${item.label} · ${series.label}: ${values[index][si].toLocaleString()}`}</title></rect> }))}
          {chartType !== "bar" && dataset.series.map((series, si) => { const points = dataset.data.map((_, index) => `${xAt(index)},${yAt(values[index][si])}`).join(" "); const color = series.color ?? palette[si % palette.length]; return <g key={series.key}>{chartType === "area" && <polygon points={`${plotLeft},${plotBottom} ${points} ${xAt(dataset.data.length - 1)},${plotBottom}`} fill={color} fillOpacity=".12" />}<polyline points={points} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" />{dataset.data.map((item, index) => <circle key={item.label} cx={xAt(index)} cy={yAt(values[index][si])} r="4" fill={color}><title>{`${item.label} · ${series.label}: ${values[index][si].toLocaleString()}`}</title></circle>)}</g> })}
          {dataset.data.map((item, index) => <text key={item.label} x={xAt(index)} y="232" textAnchor="middle" className="fill-muted-foreground text-[11px]">{item.label.length > 16 ? item.label.slice(0, 14) + "…" : item.label}</text>)}
        </svg></div>}
        {chartType !== "donut" && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground" aria-label="Chart series">
          {dataset.series.map((series, index) => <span className="inline-flex items-center gap-1.5" key={series.key}><span className="size-2 rounded-full" style={{ background: series.color ?? palette[index % palette.length] }} />{series.label}</span>)}
          {dataset.unit && <span className="ml-auto">{dataset.unit}</span>}
        </div>}
      </>}
    </CardContent>
  </Card>
}
