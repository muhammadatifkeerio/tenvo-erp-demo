"use client"

import { useState } from "react"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { modulePath } from "@/lib/erp-navigation"
import { AppShell } from "@/components/app-shell"
import { SectionCards } from "@/components/section-cards"
import { OperationsCharts, PendingActions, PortActivity } from "@/components/chart-area-interactive"
import { DataTable } from "@/components/data-table"
import { operations } from "./operations-data"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { money } from "@/lib/operations-workspace"
import { LiveOverview } from "./live-overview"
import { Button } from "@/components/ui/button"

export function DashboardWorkspace({ data }: { data: typeof operations }) {
  const [query, setQuery] = useState("")
  const [view, setView] = useState<"overview" | "workspace">("overview")
  const { workspace } = useOperationsWorkspace()
  const consignments = workspace.jobs.map((job) => {
    const original = operations.consignments.find((item) => item.job === job.id)
    const originalFee = original ? Number(original.fee.replace(/[^0-9.]/g, "")) : undefined
    return { job: job.id, client: job.client, gd: job.gd, port: job.port, status: job.status,
      fee: original && originalFee === job.fee ? original.fee : money(job.fee) }
  })
  return (
    <AppShell query={query} onQueryChange={setQuery} period={view === "overview" ? data.period : undefined}>
          <div className="@container/dashboard flex min-w-0 w-full flex-col gap-5 p-4 md:gap-6 md:p-6">
            <section id="overview" className="flex scroll-mt-24 flex-col gap-4">
              <div className="dashboard-enter flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-1">
                  <h1 className="text-2xl font-semibold tracking-tight">Operations Overview</h1>
                  <p className="text-sm text-muted-foreground">{view === "workspace" ? "Current workspace performance and work queues" : "Monthly operations, revenue and pending actions · " + data.period}</p>
                </div>
                <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={modulePath("operations", "Job Tracking")}>Open job register</Link>
              </div>
              <div className="flex gap-2" aria-label="Overview data source">
                <Button size="sm" variant={view === "overview" ? "default" : "outline"} aria-pressed={view === "overview"} onClick={() => setView("overview")}>Overview</Button>
                <Button size="sm" variant={view === "workspace" ? "default" : "outline"} aria-pressed={view === "workspace"} onClick={() => setView("workspace")}>Workspace</Button>
              </div>
              {view === "overview" && <SectionCards metrics={data.metrics} />}
            </section>
            {view === "workspace" && <LiveOverview />}
            {view === "overview" && <div className="dashboard-enter grid min-w-0 gap-4 [--enter-delay:190ms] @min-[40rem]/dashboard:grid-cols-2 @min-[58rem]/dashboard:grid-cols-[minmax(0,2fr)_minmax(13rem,1fr)_minmax(12rem,0.9fr)] @min-[40rem]/dashboard:[&>div:first-child]:col-span-2 @min-[58rem]/dashboard:[&>div:first-child]:col-span-1">
              <OperationsCharts data={data} />
              <PendingActions actions={data.actions} />
            </div>}
            <div className="dashboard-enter grid min-w-0 gap-4 [--enter-delay:260ms] @min-[64rem]/dashboard:grid-cols-[minmax(0,2.5fr)_minmax(14rem,1fr)]">
              <DataTable data={consignments} query={query} onQueryChange={setQuery} />
              {view === "overview" && <PortActivity ports={data.ports} />}
            </div>
            <p className="dashboard-enter rounded-lg border bg-muted/40 p-4 text-sm [--enter-delay:320ms]">
              <strong className="block font-medium">Client Reimbursements ≠ Agency Revenue</strong>
              <span className="text-muted-foreground">Track every expense by Job / GD Number</span>
            </p>
          </div>
    </AppShell>
  )
}
