import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { operations } from "@/app/dashboard/operations-data"

type Operations = typeof operations

function TrendPlot({ trend, compact = false }: { trend: Operations["trend"]; compact?: boolean }) {
  const left = compact ? 30 : 44
  const last = compact ? 276 : 474
  const right = compact ? 300 : 530
  const bottom = compact ? 168 : 188
  const height = compact ? 142 : 162
  const fontSize = compact ? 11 : 12
  const x = (index: number) => left + index / Math.max(1, trend.length - 1) * (last - left)
  const y = (value: number) => bottom - value * height
  const series = [
    { key: "jobs", color: "var(--chart-1)", values: trend.map((point, index) => ({ x: x(index), y: y(point.jobs / 200), label: String(point.jobs) })) },
    { key: "revenue", color: "var(--chart-3)", values: trend.map((point, index) => ({ x: x(index), y: y(point.revenue / 2), label: point.revenue.toFixed(2) })) },
  ]
  return (
    <svg viewBox={compact ? "0 0 320 200" : "0 0 580 230"} role="img"
      aria-label="Monthly jobs and service revenue from July to December 2026"
      className={compact ? "w-full @min-[30rem]/chart:hidden" : "hidden w-full @min-[30rem]/chart:block"}>
      {[0, 50, 100, 150, 200].map((tick) => {
        const tickY = y(tick / 200)
        return <g key={tick}>
          <line x1={left} x2={compact ? 288 : 516} y1={tickY} y2={tickY} stroke="var(--border)" />
          <text x={left - 7} y={tickY + 4} textAnchor="end" fontSize={fontSize} fill="var(--muted-foreground)">{tick}</text>
          <text x={right} y={tickY + 4} fontSize={fontSize} fill="var(--muted-foreground)">{(tick / 100).toFixed(1)}</text>
        </g>
      })}
      {series.map((item) => <g key={item.key} fill={item.color}>
        <polyline points={item.values.map((point) => point.x + "," + point.y).join(" ")} fill="none" stroke={item.color} strokeWidth="2" />
        {item.values.map((point, index) => <g key={index}>
          <circle cx={point.x} cy={point.y} r="3" />
          <text x={point.x} y={point.y + (item.key === "jobs" ? 16 : -8)} textAnchor="middle" fontSize={fontSize}>{point.label}</text>
        </g>)}
      </g>)}
      {trend.map((point, index) => (!compact || index === 0 || index === 2 || index === trend.length - 1) &&
        <text key={point.month} x={x(index)} y={bottom + 25} textAnchor="middle" fontSize={fontSize} fill="var(--muted-foreground)">{point.month}</text>
      )}
    </svg>
  )
}

export function OperationsCharts({ data }: { data: Operations }) {
  const total = data.statuses.reduce((sum, status) => sum + status.count, 0)
  const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"]
  return (
    <>
      <Card className="@container/chart min-w-0">
        <CardHeader><CardTitle>Monthly Job & Revenue Trend</CardTitle><CardDescription>Jobs and service revenue in PKR million</CardDescription></CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span><span className="mr-1 inline-block size-2 rounded-full bg-chart-1" />Jobs</span>
            <span><span className="mr-1 inline-block size-2 rounded-full bg-chart-3" />Service revenue</span>
          </div>
          <TrendPlot trend={data.trend} />
          <TrendPlot trend={data.trend} compact />
        </CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader><CardTitle>Job Status</CardTitle><CardDescription>Distribution of active jobs</CardDescription></CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <div className="relative size-32 shrink-0">
            <svg viewBox="0 0 100 100" className="size-full" role="img" aria-label="Job status distribution">
              <g transform="rotate(-90 50 50)">{data.statuses.map((status, index) => {
                const length = total ? status.count / total * 238.76 : 0
                const start = data.statuses.slice(0, index).reduce((sum, item) => sum + item.count, 0) / (total || 1) * 238.76
                return <circle key={status.name} cx="50" cy="50" r="38" fill="none" stroke={colors[index]} strokeWidth="18" strokeDasharray={length + " " + (238.76 - length)} strokeDashoffset={-start} />
              })}</g>
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><strong className="text-xl tabular-nums">{total}</strong><span className="text-xs text-muted-foreground">Total Jobs</span></div>
          </div>
          <ul className="flex w-full flex-col gap-2 text-sm">{data.statuses.map((status, index) => (
            <li key={status.name} className="flex items-start gap-2"><span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: colors[index] }} /><span className="min-w-0 flex-1 leading-5">{status.name}</span><span className="tabular-nums">{status.count}</span></li>
          ))}</ul>
        </CardContent>
      </Card>
    </>
  )
}

export function PendingActions({ actions }: { actions: Operations["actions"] }) {
  return <Card><CardHeader><CardTitle>Pending Actions</CardTitle></CardHeader>
    <CardContent><ul className="flex flex-col divide-y">{actions.map((action) => <li key={action.title} className="flex flex-col gap-1.5 py-3 text-sm first:pt-0 last:pb-0">
      <span className="font-medium leading-5">{action.title}</span><span className="text-muted-foreground tabular-nums">{action.detail}</span>
    </li>)}</ul></CardContent></Card>
}

export function PortActivity({ ports }: { ports: Operations["ports"] }) {
  const max = Math.max(...ports.map((port) => port.jobs))
  return <Card><CardHeader><CardTitle>Port-wise Activity</CardTitle></CardHeader><CardContent>
    <ul className="flex flex-col gap-4">{ports.map((port) => <li key={port.name} className="flex items-center gap-3 text-sm">
      <span className="w-10 font-medium">{port.name}</span><span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-chart-2" style={{ width: (max ? port.jobs / max * 100 : 0) + "%" }} /></span>
      <span className="text-right whitespace-nowrap text-muted-foreground tabular-nums">{port.jobs} Jobs</span>
    </li>)}</ul>
  </CardContent></Card>
}
