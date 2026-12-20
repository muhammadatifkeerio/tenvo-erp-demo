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
import { numberPrefixes, documentTypes, jobSchema, jobStatuses, money, nextId, type Job } from "@/lib/operations-workspace"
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
      {existing && <FormField label="Job status" htmlFor="job-status"><select id="job-status" name="status" className={selectClass} defaultValue={existing.status}>{jobStatuses.map((status) => <option key={status}>{status}</option>)}</select></FormField>}
    </div>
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
  const current = workspace.jobs.find((item) => item.id === job.id) ?? job
  const index = jobStatuses.findIndex((status) => status === current.status)
  return <>
    <DetailSheet open={!editing} onClose={onClose} title={current.id} description="Consignment details">
      <StatusBadge status={current.status} />
      <DetailList items={[
        { label: "Client", value: current.client }, { label: "Direction", value: current.direction },
        { label: "Port / terminal", value: current.port }, { label: "Bill of lading", value: current.bl },
        { label: "GD number", value: current.gd }, { label: "Service fee", value: money(current.fee) },
      ]} />
      <div className="space-y-3"><h3 className="font-semibold">Clearance progress</h3>
        <ol className="space-y-2">{jobStatuses.map((status, step) => <li key={status} className="flex items-center gap-3 text-sm">
          <span className={"size-2.5 rounded-full " + (step <= index ? "bg-primary" : "bg-muted-foreground/30")} />
          <span className={step === index ? "font-semibold" : "text-muted-foreground"}>{status}</span>
        </li>)}</ol>
      </div>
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
  const jobs = workspace.jobs
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={title ?? (documents ? "GD Filing" : "Job Tracking")} description={documents ? "Review declaration references and document readiness by consignment." : "Track consignments through clearance and review their documents."}
      action={<Link className={buttonVariants()} href={modulePath("operations", "New Job / BL")}><PlusIcon /> New job</Link>} />
    <StatStrip items={[
      { label: "Total jobs", value: String(jobs.length), detail: "Current register" },
      { label: "In clearance", value: String(jobs.filter((job) => job.status === "In Clearance" || job.status === "Customs Exam").length) },
      { label: "Documents pending", value: String(jobs.filter((job) => job.documents.length < documentTypes.length).length) },
      { label: "Delivered", value: String(jobs.filter((job) => job.status === "Delivered").length) },
    ]} />
    <Register title={documents ? "Declaration register" : "Consignment register"} rows={jobs}
      searchText={(job) => [job.id, job.client, job.gd, job.port, job.bl].join(" ")} statusOf={(job) => job.status} onSelect={setSelected}
      columns={[
        { label: documents ? "GD number" : "Job number", value: (job) => <span className="font-medium">{documents ? job.gd || "Unassigned" : job.id}</span> },
        { label: "Client", value: (job) => job.client }, { label: "Terminal", value: (job) => job.port },
        { label: documents ? "Documents" : "Direction", value: (job) => documents ? job.documents.length + " / " + documentTypes.length : job.direction },
        { label: "Status", value: (job) => <StatusBadge status={job.status} /> },
      ]} />
    {selected && <JobDetails key={selected.id} job={selected} onClose={() => setSelected(null)} />}
  </div>
}

