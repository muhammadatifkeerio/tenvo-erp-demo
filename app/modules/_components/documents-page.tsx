"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import Image from "next/image"
import { FileArrowUpIcon, PlusIcon } from "@phosphor-icons/react"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { documentRecordSchema, documentTypes, nextId, numberPrefixes, today, type DocumentRecord, type Workspace } from "@/lib/operations-workspace"
import { modulePath } from "@/lib/erp-navigation"
import { PageHeading, Register, StatusBadge, DetailSheet, DetailList, FormDialog, FormField, selectClass } from "./register-ui"
import { InteractiveAnalyticsChart, type AnalyticsDataset } from "@/components/interactive-analytics-chart"

const categories = [...documentTypes, "Delivery order", "Certificate", "Other"] as const
const maxBytes = 750 * 1024
type Version = DocumentRecord["versions"][number]

function readVersion(file: File): Promise<Version> {
  return new Promise((resolve, reject) => {
    if (file.size > maxBytes) { reject(new Error("Choose a file smaller than 750 KB.")); return }
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === "string"
      ? resolve({ name: file.name, type: file.type, data: reader.result, date: today() })
      : reject(new Error("The file could not be read."))
    reader.onerror = () => reject(new Error("The file could not be read."))
    reader.readAsDataURL(file)
  })
}

function updateDocument(state: Workspace, record: DocumentRecord): Workspace {
  const approved = record.status === "Approved" || record.status === "Completed"
  const category = documentTypes.find((item) => item === record.category)
  return { ...state, documentRecords: state.documentRecords.map((item) => item.id === record.id ? record : item),
    jobs: approved && category ? state.jobs.map((job) => job.id === record.job && !job.documents.includes(category)
      ? { ...job, documents: [...job.documents, category] } : job) : state.jobs }
}

function DocumentForm({ onSaved }: { onSaved: () => void }) {
  const { workspace, update } = useOperationsWorkspace()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const file = form.get("file")
    setBusy(true)
    try {
      const versions = file instanceof File && file.size ? [await readVersion(file)] : []
      const result = documentRecordSchema.safeParse({
        id: nextId(numberPrefixes.document, workspace.documentRecords.map((item) => item.id)),
        job: form.get("job"), title: String(form.get("title") ?? "").trim(), category: form.get("category"),
        status: "Draft", expiry: form.get("expiry"), externalReference: "", notes: String(form.get("notes") ?? "").trim(), versions,
      })
      if (!result.success || !workspace.jobs.some((job) => job.id === result.data.job)) { setError("Select a job and enter a document title."); return }
      update((state) => ({ ...state, documentRecords: [result.data, ...state.documentRecords] }))
      onSaved()
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The file could not be read.") }
    finally { setBusy(false) }
  }
  return <form onSubmit={submit} className="flex flex-col gap-4">
    <FormField label="Job" htmlFor="doc-job"><select id="doc-job" name="job" required className={selectClass}>
      <option value="">Select job</option>{workspace.jobs.map((job) => <option key={job.id} value={job.id}>{job.id} · {job.client}</option>)}
    </select></FormField>
    <FormField label="Document title" htmlFor="doc-title"><Input id="doc-title" name="title" required /></FormField>
    <FormField label="Category" htmlFor="doc-category"><select id="doc-category" name="category" className={selectClass}>{categories.map((item) => <option key={item}>{item}</option>)}</select></FormField>
    <FormField label="Expiry date, if applicable" htmlFor="doc-expiry"><Input id="doc-expiry" name="expiry" type="date" /></FormField>
    <FormField label="Attachment" htmlFor="doc-file"><Input id="doc-file" name="file" type="file" /><span className="text-xs text-muted-foreground">Up to 750 KB per version. An attachment can be added later.</span></FormField>
    <FormField label="Notes" htmlFor="doc-notes"><Textarea id="doc-notes" name="notes" /></FormField>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button type="submit" disabled={busy || !workspace.jobs.length}>Save document</Button>
  </form>
}

function DocumentDetail({ record, onClose }: { record: DocumentRecord, onClose: () => void }) {
  const { workspace, update } = useOperationsWorkspace()
  const [error, setError] = useState("")
  const [preview, setPreview] = useState<number | null>(null)
  const [reference, setReference] = useState(record.externalReference)
  const [notes, setNotes] = useState(record.notes)
  const current = workspace.documentRecords.find((item) => item.id === record.id) ?? record
  function save(status: DocumentRecord["status"]) {
    update((state) => updateDocument(state, { ...current, status, externalReference: reference.trim(), notes: notes.trim() }))
  }
  async function addVersion(file: File) {
    try {
      const version = await readVersion(file)
      update((state) => updateDocument(state, { ...current, status: "Draft", versions: [...current.versions, version] }))
      setError(""); setPreview(null)
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The file could not be read.") }
  }
  const next: Partial<Record<DocumentRecord["status"], DocumentRecord["status"]>> = { Draft: "Pending", Pending: "Submitted", Submitted: "Approved", Approved: "Completed" }
  const nextStatus = next[current.status]
  const version = preview === null ? undefined : current.versions[preview]
  return <DetailSheet open onClose={onClose} title={current.title} description={current.id + " · " + current.category}>
    <StatusBadge status={current.status} />
    <DetailList items={[{ label: "Job", value: current.job }, { label: "Expiry", value: current.expiry || "Not recorded" },
      { label: "Versions", value: current.versions.length }]} />
    <FormField label="External reference" htmlFor="doc-reference"><Input id="doc-reference" value={reference} onChange={(event) => setReference(event.target.value)} /></FormField>
    <FormField label="Review notes" htmlFor="doc-review-notes"><Textarea id="doc-review-notes" value={notes} onChange={(event) => setNotes(event.target.value)} /></FormField>
    <Button variant="outline" onClick={() => save(current.status)}>Save notes</Button>
    <div className="space-y-3"><h3 className="font-semibold">Version history</h3>
      {current.versions.length ? current.versions.map((item, index) => <div key={index} className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm">
        <span className="min-w-0 flex-1 break-all">V{index + 1} · {item.name}</span>
        <Button size="sm" variant="outline" onClick={() => setPreview(index)}>Preview</Button>
        <a className={buttonVariants({ size: "sm", variant: "outline" })} href={item.data} download={item.name}>Download</a>
      </div>) : <p className="text-sm text-muted-foreground">No attachments recorded.</p>}
      {version && <div className="space-y-2">
        {version.type.startsWith("image/") ? <Image src={version.data} alt={version.name} width={800} height={500} unoptimized className="max-h-80 w-full rounded-lg object-contain" /> :
          version.type === "application/pdf" || version.type.startsWith("text/") ? <iframe title={"Preview " + version.name} src={version.data} className="h-80 w-full rounded-lg border" /> :
            <p className="text-sm text-muted-foreground">Preview is unavailable for this file type. Download the version to view it.</p>}
        <Button size="sm" variant="outline" onClick={() => setPreview(null)}>Close preview</Button>
      </div>}
      <label className={buttonVariants({ variant: "outline" }) + " cursor-pointer"}><FileArrowUpIcon /> Add version
        <input className="sr-only" type="file" onChange={(event) => { const file = event.target.files?.[0]; if (file) void addVersion(file); event.target.value = "" }} /></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
    <div className="space-y-2"><h3 className="font-semibold">Workflow</h3>
      <p className="text-sm text-muted-foreground">Status changes record internal progress. External submissions are recorded manually.</p>
      <div className="flex flex-wrap gap-2">
        {nextStatus && <Button onClick={() => save(nextStatus)}>Mark {nextStatus.toLowerCase()}</Button>}
        {current.status === "Submitted" && <Button variant="outline" onClick={() => save("Rejected")}>Record rejection</Button>}
        {current.status === "Rejected" && <Button variant="outline" onClick={() => save("Draft")}>Return to draft</Button>}
      </div>
    </div>
  </DetailSheet>
}

export function DocumentsPage({ title = "Documents" }: { title?: string }) {
  const { workspace } = useOperationsWorkspace()
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [status, setStatus] = useState("All records")
  const rows = workspace.documentRecords.filter((item) => status === "All records" || item.status === status)
  const documentDatasets: AnalyticsDataset[] = [
    { id: "stage", label: "By stage", data: Array.from(new Set(rows.map((item) => item.status))).sort().map((label) => ({ label, count: rows.filter((item) => item.status === label).length })), series: [{ key: "count", label: "Documents" }] },
    { id: "category", label: "By category", data: Array.from(new Set(rows.map((item) => item.category))).sort().map((label) => ({ label, count: rows.filter((item) => item.category === label).length })), series: [{ key: "count", label: "Documents" }] },
  ]
  const record = workspace.documentRecords.find((item) => item.id === selected)
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={title} description="Manage consignment documents, review stages and attachment versions."
      action={<Button onClick={() => setOpen(true)}><PlusIcon /> New document</Button>} />
    <div className="flex flex-wrap gap-2" aria-label="Document stages">
      {["All records", "Draft", "Pending", "Submitted", "Approved", "Rejected", "Completed"].map((item) =>
        <Button key={item} size="sm" variant={status === item ? "default" : "outline"} aria-pressed={status === item} onClick={() => setStatus(item)}>{item}</Button>)}
    </div>
    <InteractiveAnalyticsChart title="Document register overview" description="Distribution of records matching the selected stage." datasets={documentDatasets} />
    <Register title="Document register" rows={rows} searchText={(item) => [item.id, item.title, item.job, item.category, item.externalReference].join(" ")}
      statusOf={(item) => item.status} onSelect={(item) => setSelected(item.id)} columns={[
        { label: "Document", value: (item) => item.title }, { label: "Job", value: (item) => item.job },
        { label: "Category", value: (item) => item.category }, { label: "Expiry", value: (item) => item.expiry || "—" },
        { label: "Stage", value: (item) => <StatusBadge status={item.status} /> },
      ]} />
    <Link className={buttonVariants({ variant: "outline", size: "sm" }) + " w-fit"} href={modulePath("operations", "Job Tracking")}>Open job register</Link>
    <FormDialog open={open} onClose={() => setOpen(false)} title="New document" description="Attach a document to an existing consignment.">
      {open && <DocumentForm onSaved={() => { setOpen(false); setStatus("All records") }} />}
    </FormDialog>
    {record && <DocumentDetail key={record.id} record={record} onClose={() => setSelected(null)} />}
  </div>
}
