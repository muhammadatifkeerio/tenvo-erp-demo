"use client"

import { useEffect, useState } from "react"
import { PrinterIcon, ArrowClockwiseIcon } from "@phosphor-icons/react"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { Button } from "@/components/ui/button"
import { loadWorkspaceActivity } from "../operations-actions"
import { PageHeading, Register, DetailSheet, DetailList, FormField, selectClass } from "./register-ui"

type Activity = Awaited<ReturnType<typeof loadWorkspaceActivity>>[number]

export function HistoryPage() {
  const { localActivity } = useOperationsWorkspace()
  const [rows, setRows] = useState<Activity[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    if (localActivity !== null) {
      queueMicrotask(() => setLoading(false))
      return
    }
    let active = true
    void loadWorkspaceActivity().then((data) => {
      if (active) { setRows(data); setError("") }
    }).catch(() => {
      if (active) setError("Activity could not be loaded. Try refreshing.")
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [refresh, localActivity])
  const activity = localActivity ?? rows
  const entry = activity.find((row) => row.id === selected)
  const date = (value: string) => new Date(value).toLocaleString()
  return <div className="flex flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Activity History" description="Review changes recorded across the workspace."
      action={<Button variant="outline" disabled={loading} onClick={() => { setLoading(true); setRefresh((value) => value + 1) }}><ArrowClockwiseIcon /> Refresh</Button>} />
    {loading ? <p role="status" className="text-sm text-muted-foreground">Loading activity…</p> : error ? <p role="alert" className="text-sm text-destructive">{error}</p> :
      <Register title="Recent activity" rows={activity} searchText={(row) => [row.kind, row.reference, row.action].join(" ")}
        onSelect={(row) => setSelected(row.id)} columns={[
          { label: "Record", value: (row) => row.reference }, { label: "Area", value: (row) => row.kind },
          { label: "Action", value: (row) => row.action }, { label: "Time", value: (row) => date(row.occurred) },
        ]} />}
    {entry && <DetailSheet open onClose={() => setSelected(null)} title={entry.reference} description="Activity record">
      <DetailList items={[{ label: "Area", value: entry.kind }, { label: "Action", value: entry.action }, { label: "Time", value: date(entry.occurred) }]} />
    </DetailSheet>}
  </div>
}

export function PrintFormsPage() {
  const { workspace } = useOperationsWorkspace()
  const [jobId, setJobId] = useState(workspace.jobs[0]?.id ?? "")
  const [format, setFormat] = useState("Job summary")
  const job = workspace.jobs.find((item) => item.id === jobId)
  return <div className="flex flex-col gap-6 p-4 md:p-6">
    <div className="print-controls">
      <PageHeading title="Print Forms" description="Prepare a printable record from an existing consignment."
        action={<Button disabled={!job} onClick={() => window.print()}><PrinterIcon /> Print record</Button>} />
    </div>
    <div className="print-controls grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2">
      <FormField label="Job" htmlFor="print-job"><select id="print-job" className={selectClass} value={jobId} onChange={(event) => setJobId(event.target.value)}>
        {workspace.jobs.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.client}</option>)}
      </select></FormField>
      <FormField label="Form" htmlFor="print-format"><select id="print-format" className={selectClass} value={format} onChange={(event) => setFormat(event.target.value)}>
        <option>Job summary</option><option>Document checklist</option>
      </select></FormField>
    </div>
    {job ? <article className="print-sheet max-w-3xl space-y-5 rounded-xl border bg-card p-6">
      <div className="border-b pb-4"><p className="text-sm text-muted-foreground">{workspace.company[0]?.name ?? "Clearflow"}</p>
        <h2 className="text-xl font-semibold">{format}</h2></div>
      <DetailList items={[{ label: "Job reference", value: job.id }, { label: "Client", value: job.client },
        { label: "GD number", value: job.gd }, { label: "Bill of lading", value: job.bl },
        { label: "Port", value: job.port }, { label: "Status", value: job.status }]} />
      {format === "Document checklist" && <div className="space-y-2"><h3 className="font-semibold">Received documents</h3>
        {job.documents.length ? <ul className="list-disc pl-5 text-sm">{job.documents.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="text-sm text-muted-foreground">No documents recorded.</p>}</div>}
    </article> : <p className="text-sm text-muted-foreground">Create a job to prepare a form.</p>}
  </div>
}
