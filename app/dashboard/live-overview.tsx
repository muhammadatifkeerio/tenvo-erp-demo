"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRightIcon, ChartLineIcon, ClipboardTextIcon, WalletIcon } from "@phosphor-icons/react"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button, buttonVariants } from "@/components/ui/button"
import { modulePath } from "@/lib/erp-navigation"
import { money, today } from "@/lib/operations-workspace"
import { jobFinancials, sumMoney, workspaceOverview } from "@/lib/operations-analytics"
import { StatStrip } from "@/components/workspace-stats"
import { ChartSelect } from "@/components/chart-select"

export function LiveOverview() {
  const { workspace } = useOperationsWorkspace()
  const [from, setFrom] = useState("")
  const [through, setThrough] = useState("")
  const [selectedMonth, setSelectedMonth] = useState("")
  const [focus, setFocus] = useState<"Management" | "Operations" | "Finance">("Management")
  const validRange = !from || !through || from <= through
  const data = workspaceOverview(workspace, validRange ? from : "", validRange ? through : "")
  const max = Math.max(1, ...data.months.flatMap((row) => [Math.abs(row.revenue), Math.abs(row.costs)]))
  const selected = data.months.find((row) => row.month === selectedMonth)
  const statuses = Array.from(new Set(data.jobs.map((job) => job.status))).map((status) => ({
    status, count: data.jobs.filter((job) => job.status === status).length,
  }))
  const estimatedGross = sumMoney(data.jobs.map((job) => jobFinancials(workspace, job).gross))
  return <div className="flex min-w-0 flex-col gap-5">
    <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
      <div className="min-w-36 space-y-1"><span className="text-xs text-muted-foreground">Workspace view</span>
        <ChartSelect label="Workspace view" value={focus} onChange={(value) => setFocus(value as typeof focus)} options={[{ value: "Management", label: "Management" }, { value: "Operations", label: "Operations" }, { value: "Finance", label: "Finance" }]} /></div>
      <div className="min-w-36 space-y-1"><label htmlFor="overview-from" className="text-xs text-muted-foreground">From</label>
        <Input id="overview-from" type="date" value={from} max={through || undefined} onChange={(event) => { setFrom(event.target.value); setSelectedMonth("") }} /></div>
      <div className="min-w-36 space-y-1"><label htmlFor="overview-through" className="text-xs text-muted-foreground">Through</label>
        <Input id="overview-through" type="date" value={through} min={from || undefined} onChange={(event) => { setThrough(event.target.value); setSelectedMonth("") }} /></div>
      <Button variant="outline" onClick={() => { setFrom(""); setThrough(""); setSelectedMonth("") }}>All dates</Button>
      <p className="ml-auto text-xs text-muted-foreground">Date range applies to dated jobs and journal movements.</p>
      {!validRange && <p role="alert" className="text-sm text-destructive">The end date must follow the start date.</p>}
    </div>
    <StatStrip items={focus === "Operations" ? [
      { label: "Active jobs", value: String(data.active) }, { label: "Completed jobs", value: String(data.completed) },
      { label: "Documents pending", value: String(data.pendingDocs.length) }, { label: "Ports in use", value: String(data.ports.length) },
    ] : focus === "Finance" ? [
      { label: "Posted revenue", value: money(data.revenue) }, { label: "Net posted result", value: money(data.net) },
      { label: "Estimated job gross profit", value: money(estimatedGross) }, { label: "Cash movement", value: money(data.cash) },
      { label: "Client receivables", value: money(data.outstanding) }, { label: "Vendor payables", value: money(data.payables) },
    ] : [
      { label: "Active jobs", value: String(data.active), detail: data.completed + " completed in selection" },
      { label: "Posted revenue", value: money(data.revenue), detail: "Selected journal period" },
      { label: "Net posted result", value: money(data.net), detail: "Revenue less posted costs" },
      { label: "Cash movement", value: money(data.cash), detail: "Net movement in period" },
      { label: "Client receivables", value: money(data.outstanding), detail: "Current issued invoices" },
      { label: "Vendor payables", value: money(data.payables), detail: "Current approved bills" },
      { label: "Client advances", value: money(data.advances), detail: "Recorded receipts" },
      { label: "Overdue receivables", value: money(data.overdue), detail: data.overdueCount + " invoices" },
    ]} />
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(15rem,1fr)]">
      <Card className="min-w-0">
        <CardHeader><CardTitle className="flex items-center gap-2"><ChartLineIcon className="size-5 text-primary" /> Posted performance</CardTitle>
          <CardDescription>Revenue and costs by journal month · PKR</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4 text-xs text-muted-foreground"><span><i className="mr-1.5 inline-block size-2.5 rounded-sm bg-chart-1" />Revenue</span>
            <span><i className="mr-1.5 inline-block size-2.5 rounded-sm bg-chart-3" />Costs</span></div>
          {data.months.length ? <div className="flex min-h-44 items-end gap-2 overflow-x-auto border-b pb-2">
            {data.months.map((row) => <button key={row.month} type="button" aria-pressed={selectedMonth === row.month}
              aria-label={row.month + ": revenue " + money(row.revenue) + ", costs " + money(row.costs)}
              onClick={() => setSelectedMonth(row.month)} className="flex min-w-16 flex-1 flex-col items-center gap-2 rounded-md px-1 pt-2 hover:bg-muted aria-pressed:bg-muted">
              <span className="flex h-32 items-end gap-1"><span className="w-4 rounded-t-sm bg-chart-1" style={{ height: Math.abs(row.revenue) / max * 100 + "%" }} />
                <span className="w-4 rounded-t-sm bg-chart-3" style={{ height: Math.abs(row.costs) / max * 100 + "%" }} /></span>
              <span className="text-xs text-muted-foreground">{row.month}</span>
            </button>)}
          </div> : <div className="rounded-lg border border-dashed p-5"><p className="font-medium">No posted journals in this period</p>
            <p className="mt-1 text-sm text-muted-foreground">Post journal entries or complete billing workflows to populate this chart.</p></div>}
          {selected && <p role="status" className="text-sm">{selected.month} · Revenue {money(selected.revenue)} · Costs {money(selected.costs)}</p>}
          <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={modulePath("finance", "Journal Entries")}>Review journals <ArrowRightIcon /></Link>
        </CardContent>
      </Card>
      <Card><CardHeader><CardTitle>Job status</CardTitle><CardDescription>{data.jobs.length} jobs in the selected view</CardDescription></CardHeader>
        <CardContent className="space-y-4">{statuses.length ? statuses.map((row) => <div key={row.status} className="space-y-1.5">
          <div className="flex justify-between gap-2 text-sm"><span>{row.status}</span><span className="tabular-nums">{row.count}</span></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-chart-1" style={{ width: row.count / data.jobs.length * 100 + "%" }} /></div>
        </div>) : <p className="text-sm text-muted-foreground">No dated jobs in this range.</p>}
        <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={modulePath("operations", "Job Tracking")}>Open job register <ArrowRightIcon /></Link></CardContent>
      </Card>
    </div>
    <div className="grid min-w-0 gap-4 md:grid-cols-2">
      <Card><CardHeader><CardTitle>Port activity</CardTitle><CardDescription>Jobs by terminal in the selected period</CardDescription></CardHeader>
        <CardContent className="space-y-3">{data.ports.length ? data.ports.map((port) => <div key={port.name} className="space-y-1.5">
          <div className="flex justify-between text-sm"><span>{port.name}</span><span className="tabular-nums">{port.jobs} jobs</span></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-chart-2" style={{ width: port.jobs / data.jobs.length * 100 + "%" }} /></div>
        </div>) : <p className="text-sm text-muted-foreground">No jobs in this period.</p>}</CardContent></Card>
      <Card><CardHeader><CardTitle>Job profitability</CardTitle><CardDescription>Estimated fees less direct costs for selected jobs</CardDescription></CardHeader>
        <CardContent className="space-y-3"><p className="text-2xl font-semibold tabular-nums">{money(estimatedGross)}</p>
          <p className="text-xs text-muted-foreground">Client reimbursements are excluded from gross profit.</p>
          <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={modulePath("reports", "Job Profitability")}>Review job profitability <ArrowRightIcon /></Link>
        </CardContent></Card>
    </div>
    <Card><CardHeader><CardTitle>Work queues</CardTitle><CardDescription>Current items needing attention</CardDescription></CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-3">
        {[
          { title: "Missing documents", count: workspace.jobs.filter((job) => !["Delivered", "Closed"].includes(job.status) && job.documents.length < 4).length, href: modulePath("documentation", "Documents"), icon: ClipboardTextIcon },
          { title: "Bills awaiting approval", count: data.pendingBills, href: modulePath("payables", "Bills"), icon: WalletIcon },
          { title: "Overdue invoices", count: data.overdueCount, href: modulePath("clients", "Invoices"), icon: WalletIcon },
          { title: "Open compliance alerts", count: workspace.registers.filter((item) => item.section === "compliance-alerts" && item.status !== "Resolved").length, href: modulePath("tax", "Compliance Alerts"), icon: ClipboardTextIcon },
          { title: "Expired documents", count: workspace.documentRecords.filter((item) => item.expiry && item.expiry < today()).length, href: modulePath("documentation", "Documents"), icon: ClipboardTextIcon },
        ].map(({ title, count, href, icon: Icon }) => <Link key={title} href={href} className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted">
          <Icon className="size-5 text-primary" /><span className="flex-1 text-sm font-medium">{title}</span><span className="tabular-nums">{count}</span><ArrowRightIcon className="size-4 text-muted-foreground" />
        </Link>)}
      </CardContent>
    </Card>
  </div>
}
