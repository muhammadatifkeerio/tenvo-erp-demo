"use client"

import { useState, type FormEvent } from "react"
import { useTheme } from "next-themes"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { companySchema, nextId, numberPrefixes, type Workspace } from "@/lib/operations-workspace"
import { PageHeading, StatStrip, Register, FormField, selectClass, DetailSheet, DetailList } from "./register-ui"

export function CompanyPage() {
  const { workspace, update } = useOperationsWorkspace()
  const company = workspace.company[0]
  const [message, setMessage] = useState("")
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const result = companySchema.safeParse({
      id: "company", name: String(form.get("name") ?? "").trim(), address: String(form.get("address") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(), phone: String(form.get("phone") ?? "").trim(),
      taxReference: String(form.get("taxReference") ?? "").trim(),
    })
    if (!result.success) { setMessage("Enter a company name."); return }
    update((state) => ({ ...state, company: [result.data] }))
    setMessage("Company profile updated.")
  }
  return <div className="flex flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Company Profile" description="Maintain the company details used in the workspace." />
    <form onSubmit={submit} className="max-w-3xl space-y-5 rounded-xl border bg-card p-5">
      <h2 className="font-semibold">Company information</h2>
      <FormField label="Company name" htmlFor="company-name"><Input id="company-name" name="name" required defaultValue={company?.name ?? ""} /></FormField>
      <FormField label="Address" htmlFor="company-address"><Textarea id="company-address" name="address" defaultValue={company?.address} /></FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Email" htmlFor="company-email"><Input id="company-email" name="email" type="email" defaultValue={company?.email} /></FormField>
        <FormField label="Phone" htmlFor="company-phone"><Input id="company-phone" name="phone" type="tel" defaultValue={company?.phone} /></FormField>
        <FormField label="Tax reference" htmlFor="company-tax"><Input id="company-tax" name="taxReference" defaultValue={company?.taxReference} /></FormField>
      </div>
      <div className="flex items-center justify-end gap-3">{message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}<Button type="submit">Save profile</Button></div>
    </form>
  </div>
}

export function SystemSettingsPage() {
  const { theme, setTheme } = useTheme()
  return <div className="flex flex-col gap-6 p-4 md:p-6">
    <PageHeading title="System Settings" description="Manage your workspace appearance." />
    <div className="max-w-2xl space-y-4 rounded-xl border bg-card p-5">
      <h2 className="font-semibold">Appearance</h2>
      <p className="text-sm text-muted-foreground">Choose the color theme for this browser.</p>
      <div className="flex flex-wrap gap-2">{["Light", "Dark", "System"].map((option) => <Button key={option} variant={theme === option.toLowerCase() ? "default" : "outline"}
        aria-pressed={theme === option.toLowerCase()} onClick={() => setTheme(option.toLowerCase())}>{option}</Button>)}</div>
    </div>
  </div>
}

export function BusinessRulesPage() {
  const rules = [
    { title: "Consignment progression", detail: "Job status and document records are maintained in Job Tracking and Documentation." },
    { title: "Invoice posting", detail: "Issuing an invoice records receivables and agency revenue. Payment records cash and clears receivables." },
    { title: "Client advances", detail: "Recorded advances increase cash and client advance liabilities." },
    { title: "Journal balancing", detail: "Posted entries require equal debits and credits. Corrections to posted entries use reversals." },
    { title: "Reference numbering", detail: "New records receive the next available reference in their series." },
  ]
  return <div className="flex flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Business Rules" description="Review the rules applied to workspace transactions." />
    <div className="divide-y rounded-xl border bg-card">
      {rules.map((rule) => <div key={rule.title} className="space-y-1 p-4 md:p-5">
        <h2 className="font-semibold">{rule.title}</h2><p className="text-sm text-muted-foreground">{rule.detail}</p>
      </div>)}
    </div>
  </div>
}

export function NumberSeriesPage() {
  const { workspace } = useOperationsWorkspace()
  const [selected, setSelected] = useState<string | null>(null)
  const rows = (Object.keys(numberPrefixes) as (keyof typeof numberPrefixes)[]).map((key) => {
    const collection: Record<keyof typeof numberPrefixes, { id: string }[]> = {
      job: workspace.jobs, invoice: workspace.invoices, expense: workspace.expenses, advance: workspace.advances,
      bill: workspace.bills, journal: workspace.journals, register: workspace.registers, report: workspace.savedReports,
      party: workspace.parties,
      document: workspace.documentRecords,
    }
    return { id: numberPrefixes[key], name: key[0].toUpperCase() + key.slice(1), next: nextId(numberPrefixes[key], collection[key].map((item) => item.id)) }
  })
  return <div className="flex flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Account Series" description="Review the reference prefixes and next numbers assigned to workspace records." />
    <Register title="Number series" rows={rows} searchText={(item) => [item.id, item.name, item.next].join(" ")}
      onSelect={(item) => setSelected(item.id)} columns={[{ label: "Record type", value: (item) => item.name }, { label: "Prefix", value: (item) => item.id }, { label: "Next reference", value: (item) => item.next }]} />
    {rows.filter((item) => item.id === selected).map((item) => <DetailSheet key={item.id} open onClose={() => setSelected(null)} title={item.name} description="Number series">
      <DetailList items={[{ label: "Prefix", value: item.id }, { label: "Next reference", value: item.next }]} />
    </DetailSheet>)}
  </div>
}

type SavedReport = Workspace["savedReports"][number]
export function CustomReportsPage() {
  const { workspace, update } = useOperationsWorkspace()
  const [groupBy, setGroupBy] = useState<SavedReport["groupBy"]>("Port")
  const [metric, setMetric] = useState<SavedReport["metric"]>("Job count")
  const [selected, setSelected] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [message, setMessage] = useState("")
  const groups = new Map<string, { id: string, count: number, fee: number, jobs: string[] }>()
  for (const job of workspace.jobs) {
    const key = groupBy === "Port" ? job.port : groupBy === "Client" ? job.client : job.status
    const row = groups.get(key) ?? { id: key, count: 0, fee: 0, jobs: [] }
    row.count++; row.fee += job.fee; row.jobs.push(job.id); groups.set(key, row)
  }
  const rows = Array.from(groups.values())
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    update((state) => ({ ...state, savedReports: [{ id: nextId(numberPrefixes.report, state.savedReports.map((item) => item.id)), name: trimmed, groupBy, metric }, ...state.savedReports] }))
    setName(""); setMessage("Report saved.")
  }
  const selectedRow = rows.find((item) => item.id === selected)
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Custom Reports" description="Build and save grouped views of consignment activity." />
    <div className="grid gap-4 rounded-xl border bg-card p-4 md:grid-cols-3">
      <FormField label="Group by" htmlFor="report-group"><select id="report-group" className={selectClass} value={groupBy} onChange={(event) => {
        const value = event.target.value
        if (value === "Port" || value === "Client" || value === "Status") setGroupBy(value)
      }}>{["Port", "Client", "Status"].map((item) => <option key={item}>{item}</option>)}</select></FormField>
      <FormField label="Measure" htmlFor="report-metric"><select id="report-metric" className={selectClass} value={metric} onChange={(event) => {
        const value = event.target.value
        if (value === "Job count" || value === "Service fees") setMetric(value)
      }}><option>Job count</option><option>Service fees</option></select></FormField>
      <FormField label="Saved view" htmlFor="report-saved"><select id="report-saved" className={selectClass} defaultValue="" onChange={(event) => {
        const report = workspace.savedReports.find((item) => item.id === event.target.value)
        if (report) { setGroupBy(report.groupBy); setMetric(report.metric) }
      }}><option value="">Select a report</option>{workspace.savedReports.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField>
      <form onSubmit={save} className="flex items-end gap-2 md:col-span-3">
        <FormField label="Report name" htmlFor="report-name"><Input id="report-name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Name this view" /></FormField>
        <Button type="submit">Save view</Button>
      </form>
      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    </div>
    <StatStrip items={[{ label: "Groups", value: String(rows.length) }, { label: "Jobs", value: String(workspace.jobs.length) }]} />
    <Register title="Report results" rows={rows} searchText={(item) => [item.id, ...item.jobs].join(" ")} onSelect={(item) => setSelected(item.id)}
      columns={[{ label: groupBy, value: (item) => item.id }, { label: metric, value: (item) => metric === "Job count" ? item.count : new Intl.NumberFormat("en-PK").format(item.fee) + " PKR" }]} />
    {selectedRow && <div className="rounded-lg border bg-card p-4"><h2 className="font-semibold">{selectedRow.id}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{selectedRow.jobs.join(", ")}</p><Button className="mt-3" variant="outline" size="sm" onClick={() => setSelected(null)}>Close details</Button></div>}
  </div>
}

