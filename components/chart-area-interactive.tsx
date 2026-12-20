"use client"

import { useEffect, useRef, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InteractiveAnalyticsChart, type AnalyticsDataset } from "@/components/interactive-analytics-chart"
import { ChartSelect } from "@/components/chart-select"
import type { operations } from "@/app/dashboard/operations-data"

type Operations = typeof operations

export function OperationsCharts({ data }: { data: Operations }) {
  const [trendType, setTrendType] = useState<"line" | "bar" | "area">("line")
  const [trendData, setTrendData] = useState<"both" | "jobs" | "revenue">("both")
  const trendRef = useRef<HTMLDivElement>(null)
  const [trendWidth, setTrendWidth] = useState(700)
  useEffect(() => {
    const element = trendRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setTrendWidth(Math.max(300, entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const showJobs = trendData !== "revenue"
  const showRevenue = trendData !== "jobs"
  const trendX = (index: number) => 58 + index * ((trendWidth - 118) / Math.max(1, data.trend.length - 1))
  const trendY = (value: number, max: number) => 300 - value / max * 240
  const status: AnalyticsDataset = { id: "status", label: "Job status", centerLabel: "Total Jobs", data: data.statuses.map((item) => ({ label: item.name, count: item.count })), series: [{ key: "count", label: "Jobs" }] }
  return <>
    <Card className="min-w-0">
      <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between"><div><CardTitle>Monthly Job &amp; Revenue Trend</CardTitle><CardDescription>Jobs and service revenue in PKR million</CardDescription></div>
        <div className="flex flex-wrap gap-2"><ChartSelect label="Monthly trend data" value={trendData} onChange={(value) => setTrendData(value as typeof trendData)} options={[{ value: "both", label: "Jobs & revenue" }, { value: "jobs", label: "Jobs only" }, { value: "revenue", label: "Revenue only" }]} /><ChartSelect label="Monthly job and revenue chart type" value={trendType} onChange={(value) => setTrendType(value as typeof trendType)} options={[{ value: "line", label: "Line" }, { value: "area", label: "Area" }, { value: "bar", label: "Bar" }]} /></div>
      </CardHeader>
      <CardContent>
        <div className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">{showJobs && <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-chart-1" />Jobs</span>}{showRevenue && <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-chart-2" />Service revenue</span>}</div>
        <div ref={trendRef} className="h-80 min-w-0 w-full"><svg viewBox={`0 0 ${trendWidth} 380`} preserveAspectRatio="none" className="block size-full" role="img" aria-label={`${showJobs ? "Monthly jobs" : ""}${showJobs && showRevenue ? " and " : ""}${showRevenue ? "monthly service revenue" : ""} from July to December 2026`}>
          {[0, 50, 100, 150, 200].map((tick) => { const y = trendY(tick, 200); return <g key={tick}><line x1="58" x2={trendWidth - 60} y1={y} y2={y} stroke="var(--border)" /><text x="49" y={y + 4} textAnchor="end" className="fill-muted-foreground text-[13px]">{tick}</text>{showRevenue && <text x={trendWidth - 50} y={y + 4} className="fill-muted-foreground text-[13px]">{(tick / 100).toFixed(1)}</text>}</g> })}
          {data.trend.map((point, index) => <text key={point.month} x={trendX(index)} y="345" textAnchor="middle" className="fill-muted-foreground text-[13px]">{point.month}</text>)}
          {trendType === "bar" ? data.trend.map((point, index) => <g key={point.month}>{showJobs && <rect x={trendX(index) - (showRevenue ? 17 : 8)} y={trendY(point.jobs, 200)} width={showRevenue ? 15 : 24} height={300 - trendY(point.jobs, 200)} rx="3" fill="var(--chart-1)" />}{showRevenue && <rect x={trendX(index) + (showJobs ? 2 : -8)} y={trendY(point.revenue, 2)} width={showJobs ? 15 : 24} height={300 - trendY(point.revenue, 2)} rx="3" fill="var(--chart-2)" />}</g>) : <>
            {trendType === "area" && <>{showJobs && <polygon points={`58,300 ${data.trend.map((point, index) => `${trendX(index)},${trendY(point.jobs, 200)}`).join(" ")} ${trendX(data.trend.length - 1)},300`} fill="var(--chart-1)" fillOpacity=".12" />}{showRevenue && <polygon points={`58,300 ${data.trend.map((point, index) => `${trendX(index)},${trendY(point.revenue, 2)}`).join(" ")} ${trendX(data.trend.length - 1)},300`} fill="var(--chart-2)" fillOpacity=".12" />}</>}
            {showJobs && <polyline points={data.trend.map((point, index) => `${trendX(index)},${trendY(point.jobs, 200)}`).join(" ")} fill="none" stroke="var(--chart-1)" strokeWidth="2.5" strokeLinejoin="round" />}{showRevenue && <polyline points={data.trend.map((point, index) => `${trendX(index)},${trendY(point.revenue, 2)}`).join(" ")} fill="none" stroke="var(--chart-2)" strokeWidth="2.5" strokeLinejoin="round" />}
            {data.trend.map((point, index) => <g key={point.month}>{showJobs && <><circle cx={trendX(index)} cy={trendY(point.jobs, 200)} r="3.5" fill="var(--chart-1)" /><text x={trendX(index)} y={trendY(point.jobs, 200) + 19} textAnchor="middle" className="fill-chart-1 text-[13px]">{point.jobs}</text></>}{showRevenue && <><circle cx={trendX(index)} cy={trendY(point.revenue, 2)} r="3.5" fill="var(--chart-2)" /><text x={trendX(index)} y={trendY(point.revenue, 2) - 10} textAnchor="middle" className="fill-chart-2 text-[13px]">{point.revenue.toFixed(2)}</text></>}</g>)}
          </>}
        </svg></div>
      </CardContent>
    </Card>
    <InteractiveAnalyticsChart title="Job Status" description="Distribution of active jobs" datasets={[status]} initialType="donut" />
  </>
}

export function PendingActions({ actions }: { actions: Operations["actions"] }) {
  return <Card><CardHeader><CardTitle>Pending Actions</CardTitle></CardHeader>
    <CardContent><ul className="flex flex-col divide-y">{actions.map((action) => <li key={action.title} className="flex flex-col gap-1.5 py-3 text-sm first:pt-0 last:pb-0">
      <span className="font-medium leading-5">{action.title}</span><span className="text-muted-foreground tabular-nums">{action.detail}</span>
    </li>)}</ul></CardContent></Card>
}

export function PortActivity({ ports }: { ports: Operations["ports"] }) {
  const dataset: AnalyticsDataset = { id: "ports", label: "Port activity", unit: "Jobs", data: ports.map((port) => ({ label: port.name, jobs: port.jobs })), series: [{ key: "jobs", label: "Jobs" }] }
  return <InteractiveAnalyticsChart title="Port-wise activity" description="Consignment volume by port." datasets={[dataset]} />
}
