"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { ArrowRightIcon, ChartBarIcon, FileTextIcon, PlusIcon, ReceiptIcon } from "@phosphor-icons/react"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { accountGroups, accountSchema, money, today, type Workspace } from "@/lib/operations-workspace"
import { modules, modulePath } from "@/lib/erp-navigation"
import { PageHeading, StatStrip, Register, DetailSheet, DetailList, FormDialog, FormField, selectClass } from "./register-ui"
import { InteractiveAnalyticsChart, type AnalyticsDataset } from "@/components/interactive-analytics-chart"

type Account = Workspace["accounts"][number]
function groupName(id: Account["group"]) { return modules.find((item) => item.id === id)?.title ?? id }

export function AccountsPage({ groupId, accountName }: { groupId?: Account["group"], accountName?: string }) {
  const { workspace, update } = useOperationsWorkspace()
  const [selected, setSelected] = useState<Account | null>(null)
  const [open, setOpen] = useState(false)
  const [group, setGroup] = useState<string>(groupId ?? "All groups")
  const [error, setError] = useState("")
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const result = accountSchema.safeParse({ id: String(form.get("code") ?? "").trim(), name: String(form.get("name") ?? "").trim(), group: form.get("group") })
    if (!result.success) { setError("Enter an account code, name and group."); return }
    const range = accountGroups.find((item) => item.id === result.data.group)
    const upper = result.data.group === "liabilities" ? 3999 : (range?.start ?? 0) + 999
    const code = Number(result.data.id)
    if (!range || !/^\d{4}$/.test(result.data.id) || code < range.start || code > upper) {
      setError("Use a four-digit code in the selected group’s range."); return
    }
    if (workspace.accounts.some((item) => item.id === result.data.id)) { setError("This account code already exists."); return }
    update((state) => ({ ...state, accounts: [...state.accounts, result.data].sort((a, b) => a.id.localeCompare(b.id)) }))
    setError(""); setOpen(false)
  }
  const rows = workspace.accounts.filter((item) => (group === "All groups" || item.group === group) && (!accountName || item.name === accountName))
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={accountName ?? (groupId ? groupName(groupId) : "Chart of Accounts")} description="Review the account structure by financial group."
      action={accountName ? <Link className={buttonVariants({ variant: "outline" })} href={modulePath("finance", "Chart of Accounts")}>Chart of accounts</Link>
        : <Button onClick={() => { setError(""); setOpen(true) }}><PlusIcon /> New account</Button>} />
    <StatStrip items={[{ label: "Accounts", value: String(workspace.accounts.length) }, { label: "Account groups", value: String(accountGroups.length) }]} />
    <div className="flex items-center gap-3"><label htmlFor="account-group-filter" className="text-sm text-muted-foreground">Account group</label>
      <select id="account-group-filter" className={selectClass + " max-w-56"} value={group} onChange={(event) => setGroup(event.target.value)}>
        <option>All groups</option>{accountGroups.map((item) => <option key={item.id} value={item.id}>{groupName(item.id)}</option>)}
      </select>
    </div>
    <Register title="Account register" rows={rows} searchText={(item) => [item.id, item.name, groupName(item.group)].join(" ")}
      onSelect={setSelected} columns={[{ label: "Code", value: (item) => item.id }, { label: "Account", value: (item) => item.name },
        { label: "Group", value: (item) => groupName(item.group) }]} />
    {selected && <DetailSheet open onClose={() => setSelected(null)} title={selected.name} description="Account details">
      <DetailList items={[{ label: "Code", value: selected.id }, { label: "Group", value: groupName(selected.group) }]} />
    </DetailSheet>}
    <FormDialog open={open} onClose={() => setOpen(false)} title="New account" description="Add an account to the chart.">
      {open && <form onSubmit={submit} className="flex flex-col gap-4">
        <FormField label="Account group" htmlFor="account-group"><select id="account-group" name="group" className={selectClass}>
          {accountGroups.map((item) => <option key={item.id} value={item.id}>{groupName(item.id)} · {item.start}–{item.id === "liabilities" ? 3999 : item.start + 999}</option>)}
        </select></FormField>
        <FormField label="Account code" htmlFor="account-code"><Input id="account-code" name="code" required placeholder="Four digits" /></FormField>
        <FormField label="Account name" htmlFor="account-name"><Input id="account-name" name="name" required /></FormField>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit">Save account</Button>
      </form>}
    </FormDialog>
  </div>
}

const reports = [
  { title: "Job Profitability", description: "Service fees, direct costs and estimated margin by job.", module: "reports", page: "Job Profitability", icon: ChartBarIcon },
  { title: "Aging Analysis", description: "Outstanding invoices grouped by time to due date.", module: "reports", page: "Aging Analysis", icon: ReceiptIcon },
  { title: "Client Ledger", description: "Posted invoices and advances by client and job.", module: "clients", page: "Client Ledger", icon: FileTextIcon },
  { title: "Profit & Loss", description: "Posted revenue, direct costs and operating expenses.", module: "finance", page: "Profit & Loss", icon: ChartBarIcon },
  { title: "Balance Sheet", description: "Asset, liability and equity balances from posted journals.", module: "finance", page: "Balance Sheet", icon: FileTextIcon },
  { title: "Cash Movement", description: "Cash and bank inflows and outflows by period.", module: "finance", page: "Cash Movement", icon: ReceiptIcon },
  { title: "General Ledger", description: "Posted account activity and running balances.", module: "finance", page: "General Ledger", icon: FileTextIcon },
  { title: "Job Tracking", description: "Consignment status and operational milestones.", module: "operations", page: "Job Tracking", icon: ChartBarIcon },
  { title: "Tax Reports", description: "Review recorded tax reports and filing progress.", module: "reports", page: "Tax Reports", icon: ReceiptIcon },
] as const

export function ReportsPage() {
  const { workspace } = useOperationsWorkspace()
  const outstanding = workspace.invoices.filter((item) => item.status === "Issued").reduce((total, item) => total + item.amount, 0)
  const reportDatasets: AnalyticsDataset[] = [
    { id: "jobs", label: "Jobs by status", unit: "Jobs", data: Array.from(new Set(workspace.jobs.map((item) => item.status))).sort().map((label) => ({ label, count: workspace.jobs.filter((item) => item.status === label).length })), series: [{ key: "count", label: "Jobs" }] },
    { id: "invoices", label: "Invoice value by status", unit: "PKR", data: Array.from(new Set(workspace.invoices.map((item) => item.status))).sort().map((label) => ({ label, amount: workspace.invoices.filter((item) => item.status === label).reduce((total, item) => total + item.amount, 0) })), series: [{ key: "amount", label: "Invoice value" }] },
  ]
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Reports & Analytics" description="Explore reports built from the current workspace." />
    <StatStrip items={[{ label: "Jobs", value: String(workspace.jobs.length) }, { label: "Outstanding invoices", value: money(outstanding) },
      { label: "Recorded expenses", value: String(workspace.expenses.length) }]} />
    <InteractiveAnalyticsChart title="Business overview" description="Switch between operational status and invoice value summaries." datasets={reportDatasets} />
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{reports.map(({ title, description, module, page, icon: Icon }) =>
      <Card key={title}><CardHeader><CardTitle className="flex items-center gap-2"><Icon className="size-5 text-primary" />{title}</CardTitle>
        <CardDescription>{description}</CardDescription></CardHeader>
        <CardContent><Link className={buttonVariants({ variant: "outline" })} href={modulePath(module, page)}>Open report <ArrowRightIcon /></Link></CardContent>
      </Card>)}</div>
  </div>
}

export function AgingPage({ creditControl = false }: { creditControl?: boolean }) {
  const { workspace } = useOperationsWorkspace()
  const [selected, setSelected] = useState<string | null>(null)
  const current = Date.parse(today() + "T00:00:00Z")
  const rows = workspace.invoices.filter((item) => item.status === "Issued").map((item) => {
    const days = Math.floor((current - Date.parse(item.due + "T00:00:00Z")) / 86400000)
    const bucket = days <= 0 ? "Not overdue" : days <= 30 ? "1–30 days" : days <= 60 ? "31–60 days" : "61+ days"
    return { ...item, days, bucket, client: workspace.jobs.find((job) => job.id === item.job)?.client ?? "Unassigned" }
  })
  const buckets = ["Not overdue", "1–30 days", "31–60 days", "61+ days"]
  const invoice = rows.find((item) => item.id === selected)
  const agingDataset: AnalyticsDataset = { id: "aging", label: "Outstanding amount by age", unit: "PKR", data: buckets.map((label) => ({ label, amount: rows.filter((item) => item.bucket === label).reduce((total, item) => total + item.amount, 0) })), series: [{ key: "amount", label: "Outstanding" }] }
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={creditControl ? "Credit Control" : "Aging Analysis"} description={"Outstanding issued invoices as of " + today() + "."} />
    <StatStrip items={buckets.map((bucket) => ({ label: bucket, value: money(rows.filter((item) => item.bucket === bucket).reduce((total, item) => total + item.amount, 0)) }))} />
    <InteractiveAnalyticsChart title="Receivables aging" description="Issued invoice balances grouped by recorded due date." datasets={[agingDataset]} />
    <Register title="Outstanding invoices" rows={rows} searchText={(item) => [item.id, item.job, item.client].join(" ")}
      statusOf={(item) => item.bucket} onSelect={(item) => setSelected(item.id)} columns={[
        { label: "Invoice", value: (item) => item.id }, { label: "Client", value: (item) => item.client },
        { label: "Due date", value: (item) => item.due }, { label: "Age", value: (item) => item.bucket },
        { label: "Amount", value: (item) => money(item.amount) },
      ]} />
    {invoice && <DetailSheet open onClose={() => setSelected(null)} title={invoice.id} description="Outstanding invoice">
      <DetailList items={[{ label: "Client", value: invoice.client }, { label: "Job", value: invoice.job },
        { label: "Due date", value: invoice.due }, { label: "Age", value: invoice.bucket }, { label: "Amount", value: money(invoice.amount) }]} />
      <Link className={buttonVariants({ variant: "outline" })} href={modulePath("clients", "Invoices")}>Open invoices</Link>
    </DetailSheet>}
  </div>
}

