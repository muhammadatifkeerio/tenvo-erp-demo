"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { PlusIcon, CheckCircleIcon, ClipboardTextIcon } from "@phosphor-icons/react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { modulePath } from "@/lib/erp-navigation"
import { numberPrefixes, documentTypes, jobSchema, jobStatuses, money, nextId, today, type Job } from "@/lib/operations-workspace"
import { jobFinancials } from "@/lib/operations-analytics"
import { InteractiveAnalyticsChart, type AnalyticsDataset } from "@/components/interactive-analytics-chart"
import { PageHeading, StatStrip, Register, StatusBadge, DetailSheet, DetailList, FormDialog, FormField, selectClass } from "./register-ui"

function JobForm({ existing, onSave }: { existing?: Job, onSave: (job: Job) => void }) {
  const { workspace } = useOperationsWorkspace()
  const [error, setError] = useState("")
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const result = jobSchema.safeParse({
      id: existing?.id ?? nextId(numberPrefixes.job, workspace.jobs.map((job) => job.id)),
      client: String(form.get("client") ?? "").trim(),
      gd: String(form.get("gd") ?? "").trim(), port: String(form.get("port") ?? "").trim(),
      bl: String(form.get("bl") ?? "").trim(), direction: form.get("direction"),
      fee: Number(form.get("fee")), status: existing ? form.get("status") : "New",
      notes: String(form.get("notes") ?? "").trim(), documents: existing?.documents ?? [],
      createdOn: existing?.createdOn ?? today(),
      shipment: {
        shipper: String(form.get("shipper") ?? "").trim(), consignee: String(form.get("consignee") ?? "").trim(),
        carrier: String(form.get("carrier") ?? "").trim(), vessel: String(form.get("vessel") ?? "").trim(),
        voyage: String(form.get("voyage") ?? "").trim(), container: String(form.get("container") ?? "").trim(),
        cargo: String(form.get("cargo") ?? "").trim(), destination: String(form.get("destination") ?? "").trim(),
        assignee: String(form.get("assignee") ?? "").trim(), deliveryOrder: String(form.get("deliveryOrder") ?? "").trim(),
        due: String(form.get("due") ?? ""), milestones: existing?.shipment.milestones ?? [],
      },
    })
    if (!result.success) { setError("Complete the required fields and enter a non-negative service fee."); return }
    setError("")
    onSave(result.data)
  }
  return <form onSubmit={submit} className="flex flex-col gap-5">
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label="Client name" htmlFor="job-client"><Input id="job-client" name="client" list="client-names" required defaultValue={existing?.client} placeholder="Enter client name" />
        <datalist id="client-names">{Array.from(new Set([...workspace.parties.filter((item) => item.kind === "Client").map((item) => item.name), ...workspace.jobs.map((item) => item.client)]))
          .map((name) => <option key={name} value={name} />)}</datalist></FormField>
      <FormField label="Shipment direction" htmlFor="job-direction"><select id="job-direction" name="direction" className={selectClass} defaultValue={existing?.direction ?? "Import"}><option>Import</option><option>Export</option></select></FormField>
      <FormField label="Port / terminal" htmlFor="job-port"><select id="job-port" name="port" className={selectClass} defaultValue={existing?.port ?? ""} required><option value="">Select terminal</option>{Array.from(new Set([...workspace.jobs.map((job) => job.port), "KPT", "QICT", "SAPT", "PICT"])).map((port) => <option key={port}>{port}</option>)}</select></FormField>
      <FormField label="Bill of lading" htmlFor="job-bl"><Input id="job-bl" name="bl" defaultValue={existing?.bl} placeholder="BL reference" /></FormField>
      <FormField label="GD number" htmlFor="job-gd"><Input id="job-gd" name="gd" defaultValue={existing?.gd} placeholder="Assigned GD reference" /></FormField>
      <FormField label="Service fee (PKR)" htmlFor="job-fee"><Input id="job-fee" name="fee" type="number" min="0" step="0.01" required defaultValue={existing?.fee} placeholder="0.00" /></FormField>
      {existing && <FormField label="Job status" htmlFor="job-status"><select id="job-status" name="status" className={selectClass} defaultValue={existing.status}>{jobStatuses.filter((status) => status !== "Closed" || existing.status === "Closed").map((status) => <option key={status}>{status}</option>)}</select></FormField>}
    </div>
    <details className="rounded-lg border p-4">
      <summary className="cursor-pointer font-medium">Shipment details</summary>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {([
          ["shipper", "Shipper"], ["consignee", "Consignee"], ["carrier", "Shipping line"], ["vessel", "Vessel"],
          ["voyage", "Voyage"], ["container", "Container reference"], ["cargo", "Cargo description"],
          ["destination", "Destination"], ["assignee", "Assigned to"], ["deliveryOrder", "Delivery order"],
        ] as const).map(([key, label]) => <FormField key={key} label={label} htmlFor={"shipment-" + key}>
          <Input id={"shipment-" + key} name={key} defaultValue={existing?.shipment[key]} />
        </FormField>)}
        <FormField label="Target clearance date" htmlFor="shipment-due"><Input id="shipment-due" name="due" type="date" defaultValue={existing?.shipment.due} /></FormField>
      </div>
    </details>
    <FormField label="Notes" htmlFor="job-notes"><Textarea id="job-notes" name="notes" defaultValue={existing?.notes} placeholder="Add handling instructions or a reference" /></FormField>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex justify-end"><Button type="submit">{existing ? "Save changes" : <><PlusIcon /> Create job</>}</Button></div>
  </form>
}

export function NewJobPage() {
  const { update } = useOperationsWorkspace()
  const [created, setCreated] = useState<Job | null>(null)
  const [formKey, setFormKey] = useState(0)
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title="New Job / BL" description="Register a consignment and capture its clearance references." />
    {created && <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-positive/30 bg-positive/10 p-4 text-sm">
      <CheckCircleIcon className="size-5 text-positive" /><span>{created.id} was added to the workspace.</span>
      <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={modulePath("operations", "Job Tracking")}>Open job tracking</Link>
      <Button variant="ghost" size="sm" onClick={() => setCreated(null)}>Dismiss</Button>
    </div>}
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <Card><CardHeader><CardTitle>Consignment details</CardTitle><CardDescription>Client, shipment and billing information</CardDescription></CardHeader>
        <CardContent><JobForm key={formKey} onSave={(job) => { update((state) => ({ ...state, jobs: [job, ...state.jobs] })); setCreated(job); setFormKey((key) => key + 1) }} /></CardContent>
      </Card>
      <Card><CardHeader><CardTitle className="flex items-center gap-2"><ClipboardTextIcon className="size-5 text-primary" /> Document checklist</CardTitle><CardDescription>Track these documents after creating the job.</CardDescription></CardHeader>
        <CardContent><ul className="divide-y">{documentTypes.map((type) => <li className="py-3 text-sm text-muted-foreground" key={type}>{type}</li>)}</ul></CardContent>
      </Card>
    </div>
  </div>
}

export function JobDetails({ job, onClose }: { job: Job, onClose: () => void }) {
  const { workspace, update } = useOperationsWorkspace()
  const [editing, setEditing] = useState(false)
  const [milestone, setMilestone] = useState("")
  const [milestoneDate, setMilestoneDate] = useState(today)
  const current = workspace.jobs.find((item) => item.id === job.id) ?? job
  const index = jobStatuses.findIndex((status) => status === current.status)
  const financials = jobFinancials(workspace, current)
  const linkedDocuments = workspace.documentRecords.filter((item) => item.job === current.id)
  const canClose = current.status === "Delivered" && !workspace.invoices.some((item) => item.job === current.id && item.status !== "Paid") &&
    !workspace.bills.some((item) => item.job === current.id && item.status !== "Paid")
  function addMilestone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!milestone.trim() || !milestoneDate) return
    update((state) => ({ ...state, jobs: state.jobs.map((item) => item.id === current.id
      ? { ...item, shipment: { ...item.shipment, milestones: [...item.shipment.milestones, { name: milestone.trim(), date: milestoneDate }] } } : item) }))
    setMilestone("")
  }
  return <>
    <DetailSheet open={!editing} onClose={onClose} title={current.id} description="Consignment details">
      <StatusBadge status={current.status} />
      <DetailList items={[
        { label: "Client", value: current.client }, { label: "Direction", value: current.direction },
        { label: "Port / terminal", value: current.port }, { label: "Bill of lading", value: current.bl },
        { label: "GD number", value: current.gd }, { label: "Service fee", value: money(current.fee) },
      ]} />
      <div className="space-y-2"><h3 className="font-semibold">Shipment</h3>
        <DetailList items={[
          { label: "Shipper", value: current.shipment.shipper }, { label: "Consignee", value: current.shipment.consignee },
          { label: "Shipping line", value: current.shipment.carrier }, { label: "Vessel / voyage", value: [current.shipment.vessel, current.shipment.voyage].filter(Boolean).join(" / ") },
          { label: "Container", value: current.shipment.container }, { label: "Cargo", value: current.shipment.cargo },
          { label: "Destination", value: current.shipment.destination }, { label: "Assigned to", value: current.shipment.assignee },
          { label: "Delivery order", value: current.shipment.deliveryOrder }, { label: "Target date", value: current.shipment.due },
        ]} />
      </div>
      <div className="space-y-3"><h3 className="font-semibold">Shipment milestones</h3>
        {current.shipment.milestones.length ? <ul className="divide-y rounded-lg border">{current.shipment.milestones.map((item, position) =>
          <li key={position} className="flex justify-between gap-3 p-3 text-sm"><span>{item.name}</span><span className="text-muted-foreground">{item.date}</span></li>)}</ul>
          : <p className="text-sm text-muted-foreground">No milestones recorded.</p>}
        <form onSubmit={addMilestone} className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <Input aria-label="Milestone name" placeholder="Milestone name" required value={milestone} onChange={(event) => setMilestone(event.target.value)} />
          <Input aria-label="Milestone date" type="date" required value={milestoneDate} onChange={(event) => setMilestoneDate(event.target.value)} />
          <Button type="submit" variant="outline" className="sm:col-span-2">Add milestone</Button>
        </form>
      </div>
      <div className="space-y-2"><h3 className="font-semibold">Financial position</h3>
        <DetailList items={[{ label: "Expected revenue", value: money(financials.expected) }, { label: "Invoiced", value: money(financials.invoiced) },
          { label: "Invoice receipts", value: money(financials.received) }, { label: "Outstanding invoices", value: money(financials.outstanding) },
          { label: "Client advances", value: money(financials.advances) }, { label: "Direct costs", value: money(financials.direct) },
          { label: "Reimbursable charges", value: money(financials.reimbursable) }, { label: "Estimated gross profit", value: money(financials.gross) }]} />
        {financials.expenses.map((expense) => <div key={expense.id} className="flex justify-between gap-2 text-sm">
          <span className="text-muted-foreground">{expense.category} · {expense.vendor}</span><span>{money(expense.amount)}</span>
        </div>)}
      </div>
      <div className="space-y-3"><h3 className="font-semibold">Clearance progress</h3>
        <ol className="space-y-2">{jobStatuses.map((status, step) => <li key={status} className="flex items-center gap-3 text-sm">
          <span className={"size-2.5 rounded-full " + (step <= index ? "bg-primary" : "bg-muted-foreground/30")} />
          <span className={step === index ? "font-semibold" : "text-muted-foreground"}>{status}</span>
        </li>)}</ol>
      </div>
      <Link className={buttonVariants({ variant: "outline" })} href={modulePath("documentation", "Documents")}>Document register · {linkedDocuments.length}</Link>
      <div className="space-y-2"><h3 className="font-semibold">Documents</h3>
        {documentTypes.map((type) => <label key={type} className="flex items-center gap-3 rounded-lg border p-3 text-sm">
          <input type="checkbox" className="size-4 accent-primary" checked={current.documents.includes(type)}
            onChange={(event) => {
              const checked = event.target.checked
              update((state) => ({ ...state, jobs: state.jobs.map((item) => item.id === current.id
                ? { ...item, documents: checked ? [...item.documents, type] : item.documents.filter((doc) => doc !== type) } : item) }))
            }} />
          {type}
        </label>)}
      </div>
      {current.notes && <p className="text-sm text-muted-foreground">{current.notes}</p>}
      {(current.status === "New" || current.status === "Documents Pending") && current.documents.length === documentTypes.length &&
        <Button onClick={() => update((state) => ({ ...state, jobs: state.jobs.map((item) => item.id === current.id ? { ...item, status: "In Clearance" } : item) }))}>
          Move to clearance
        </Button>}
      {(current.status === "In Clearance" || current.status === "Customs Exam") &&
        <Button onClick={() => update((state) => ({ ...state, jobs: state.jobs.map((item) => item.id === current.id ? { ...item, status: "Delivered" } : item) }))}>
          Mark delivered
        </Button>}
      {current.status === "Delivered" && <Button disabled={!canClose} onClick={() => update((state) => ({
        ...state, jobs: state.jobs.map((item) => item.id === current.id ? { ...item, status: "Closed" } : item),
      }))}>Close job</Button>}
      {current.status === "Delivered" && !canClose && <p className="text-sm text-muted-foreground">Complete outstanding invoices and vendor bills before closing.</p>}
      <Button variant="outline" onClick={() => setEditing(true)}>Edit job</Button>
    </DetailSheet>
    <FormDialog open={editing} onClose={() => setEditing(false)} title={"Edit " + current.id} description="Update the consignment record.">
      <JobForm existing={current} onSave={(next) => { update((state) => ({ ...state, jobs: state.jobs.map((item) => item.id === next.id ? next : item) })); setEditing(false) }} />
    </FormDialog>
  </>
}

export function JobTrackingPage({ documents = false, title }: { documents?: boolean, title?: string }) {
  const { workspace } = useOperationsWorkspace()
  const [selected, setSelected] = useState<Job | null>(null)
  const [port, setPort] = useState("")
  const [client, setClient] = useState("")
  const [carrier, setCarrier] = useState("")
  const [assignee, setAssignee] = useState("")
  const [status, setStatus] = useState("")
  const [from, setFrom] = useState("")
  const [through, setThrough] = useState("")
  const jobs = workspace.jobs.filter((job) => (!port || job.port === port) && (!client || job.client === client) &&
    (!carrier || job.shipment.carrier === carrier) && (!assignee || job.shipment.assignee === assignee) &&
    (!status || job.status === status) &&
    (!from || (job.createdOn && job.createdOn >= from)) && (!through || (job.createdOn && job.createdOn <= through)))
  const statusCounts = Array.from(new Set(jobs.map((job) => job.status))).sort().map((name) => ({ label: name, count: jobs.filter((job) => job.status === name).length }))
  const portCounts = Array.from(new Set(jobs.map((job) => job.port))).sort().map((name) => ({ label: name, count: jobs.filter((job) => job.port === name).length }))
  const directionCounts = ["Import", "Export"].map((name) => ({ label: name, count: jobs.filter((job) => job.direction === name).length })).filter((item) => item.count > 0)
  const datasets: AnalyticsDataset[] = [
    { id: "status", label: "Jobs by status", data: statusCounts, series: [{ key: "count", label: "Jobs" }] },
    { id: "port", label: "Jobs by port", data: portCounts, series: [{ key: "count", label: "Jobs" }] },
    { id: "direction", label: "Jobs by direction", data: directionCounts, series: [{ key: "count", label: "Jobs" }] },
  ]
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={title ?? (documents ? "GD Filing" : "Job Tracking")} description={documents ? "Review declaration references and document readiness by consignment." : "Track consignments through clearance and review their documents."}
      action={<Link className={buttonVariants()} href={modulePath("operations", "New Job / BL")}><PlusIcon /> New job</Link>} />
    <StatStrip items={[
      { label: "Total jobs", value: String(jobs.length), detail: "Current register" },
      { label: "In clearance", value: String(jobs.filter((job) => job.status === "In Clearance" || job.status === "Customs Exam").length) },
      { label: "Documents pending", value: String(jobs.filter((job) => job.documents.length < documentTypes.length).length) },
      { label: "Delivered", value: String(jobs.filter((job) => job.status === "Delivered").length) },
    ]} />
    <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 xl:grid-cols-3">
      {[
        { label: "Port", value: port, set: setPort, options: workspace.jobs.map((job) => job.port) },
        { label: "Client", value: client, set: setClient, options: workspace.jobs.map((job) => job.client) },
        { label: "Shipping line", value: carrier, set: setCarrier, options: workspace.jobs.map((job) => job.shipment.carrier) },
        { label: "Assigned to", value: assignee, set: setAssignee, options: workspace.jobs.map((job) => job.shipment.assignee) },
      ].map((field) => <FormField key={field.label} label={field.label} htmlFor={"filter-" + field.label.replaceAll(" ", "-")}>
        <select id={"filter-" + field.label.replaceAll(" ", "-")} className={selectClass} value={field.value} onChange={(event) => field.set(event.target.value)}>
          <option value="">All</option>{Array.from(new Set(field.options.filter(Boolean))).sort().map((option) => <option key={option}>{option}</option>)}
        </select>
      </FormField>)}
      <FormField label="Job status" htmlFor="filter-job-status"><select id="filter-job-status" className={selectClass} value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">All statuses</option>{jobStatuses.map((item) => <option key={item}>{item}</option>)}
      </select></FormField>
      <FormField label="Created from" htmlFor="jobs-from"><Input id="jobs-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></FormField>
      <FormField label="Created through" htmlFor="jobs-through"><Input id="jobs-through" type="date" min={from || undefined} value={through} onChange={(event) => setThrough(event.target.value)} /></FormField>
      <Button variant="outline" size="sm" className="w-fit" onClick={() => { setPort(""); setClient(""); setCarrier(""); setAssignee(""); setStatus(""); setFrom(""); setThrough("") }}>Clear filters</Button>
    </div>
    <InteractiveAnalyticsChart title={documents ? "Declaration overview" : "Consignment overview"} description="Charted from the records matching the filters above." datasets={datasets} />
    <Register title={documents ? "Declaration register" : "Consignment register"} rows={jobs}
      searchText={(job) => [job.id, job.client, job.gd, job.port, job.bl, job.shipment.carrier, job.shipment.container, job.shipment.assignee].join(" ")} statusOf={(job) => job.status} onSelect={setSelected}
      columns={[
        { label: documents ? "GD number" : "Job number", value: (job) => <span className="font-medium">{documents ? job.gd || "Unassigned" : job.id}</span> },
        { label: "Client", value: (job) => job.client }, { label: "Terminal", value: (job) => job.port },
        { label: documents ? "Documents" : "Direction", value: (job) => documents ? job.documents.length + " / " + documentTypes.length : job.direction },
        { label: "Status", value: (job) => <StatusBadge status={job.status} /> },
      ]} />
    {selected && <JobDetails key={selected.id} job={selected} onClose={() => setSelected(null)} />}
  </div>
}

