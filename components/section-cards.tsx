import { BriefcaseIcon, FileTextIcon, CoinsIcon, ArrowsLeftRightIcon, TrendUpIcon, WalletIcon } from "@phosphor-icons/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { operations } from "@/app/dashboard/operations-data"
import type { CSSProperties } from "react"

const icons = [BriefcaseIcon, FileTextIcon, CoinsIcon, ArrowsLeftRightIcon, TrendUpIcon, WalletIcon]
const colors = [
  "border-chart-1/25 bg-chart-1/5 text-chart-1",
  "border-chart-5/25 bg-chart-5/5 text-chart-5",
  "border-chart-2/25 bg-chart-2/5 text-chart-2",
  "border-chart-4/25 bg-chart-4/5 text-chart-4",
  "border-chart-2/25 bg-chart-2/5 text-chart-2",
  "border-chart-5/25 bg-chart-5/5 text-chart-5",
]
export function SectionCards({ metrics }: { metrics: typeof operations.metrics }) {
  return (
    <div className="grid grid-cols-2 gap-3 @min-[40rem]/dashboard:grid-cols-3 @min-[64rem]/dashboard:grid-cols-6">
      {metrics.map((metric, index) => {
        const Icon = icons[index] ?? BriefcaseIcon
        return (
          <Card key={metric.label} className={"dashboard-enter gap-2 border py-3 [--card-spacing:--spacing(4)] " + colors[index % colors.length]}
            style={{ "--enter-delay": `${40 + index * 25}ms` } as CSSProperties}>
            <CardHeader className="flex min-h-10 flex-row items-start justify-between gap-2 px-4">
              <CardDescription className="text-sm leading-5 font-medium text-foreground">{metric.label}</CardDescription>
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-background/70">
                <Icon aria-hidden className="size-4" weight="duotone" />
              </span>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-1.5 px-4">
              <CardTitle className="text-lg font-semibold whitespace-nowrap tabular-nums @min-[40rem]/dashboard:text-xl">{metric.value}</CardTitle>
              <Badge variant="secondary" className="bg-positive/10 text-positive tabular-nums">{metric.change}</Badge>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
