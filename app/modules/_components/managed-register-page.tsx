"use client"

import { useState, type FormEvent } from "react"
import { PlusIcon } from "@phosphor-icons/react"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { registerDefinitions, registerRecordSchema, type RegisterRecord } from "@/lib/operations-registers"
import { numberPrefixes, nextId, today } from "@/lib/operations-workspace"
import { PageHeading, StatStrip, Register, StatusBadge, DetailSheet, DetailList, FormDialog, FormField, selectClass } from "./register-ui"

type Definition = (typeof registerDefinitions)[number]

export function ManagedRegisterPage({ definition }: { definition: Definition }) {
  const { workspace, update } = useOperationsWorkspace()
  const [selected, setSelected] = useState<string | null>(null)
  const [editing, setEditing] = useState<RegisterRecord | "new" | null>(null)
  const [error, setError] = useState("")
  const rows = workspace.registers.filter((item) => item.section === definition.key)
  const record = rows.find((item) => item.id === selected)
  const existing = editing && editing !== "new" ? editing : undefined

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const result = registerRecordSchema.safeParse({
      id: existing?.id ?? nextId(numberPrefixes.register, workspace.registers.map((item) => item.id)), section: definition.key,
      name: String(form.get("name") ?? "").trim(), reference: String(form.get("reference") ?? "").trim(),
      date: form.get("date"), status: form.get("status"), notes: String(form.get("notes") ?? "").trim(),
    })
    if (!result.success) { setError("Complete the required fields and select a valid status."); return }
    if (rows.some((item) => item.reference === result.data.reference && item.id !== result.data.id)) {
      setError("This reference already exists in the register."); return
    }
    update((state) => ({ ...state, registers: existing
      ? state.registers.map((item) => item.id === existing.id ? result.data : item)
      : [result.data, ...state.registers] }))
    setError(""); setEditing(null)
  }
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={definition.page} description={definition.description}
      action={<Button onClick={() => { setError(""); setEditing("new") }}><PlusIcon /> New record</Button>} />
    <StatStrip items={[{ label: "Records", value: String(rows.length) },
      ...definition.statuses.map((status) => ({ label: status, value: String(rows.filter((item) => item.status === status).length) }))]} />
    <Register title={definition.page + " register"} rows={rows} searchText={(item) => [item.name, item.reference, item.date, item.status].join(" ")}
      statusOf={(item) => item.status} onSelect={(item) => setSelected(item.id)} columns={[
        { label: definition.nameLabel, value: (item) => item.name }, { label: definition.referenceLabel, value: (item) => item.reference },
        { label: definition.dateLabel, value: (item) => item.date }, { label: "Status", value: (item) => <StatusBadge status={item.status} /> },
      ]} />
    {record && !editing && <DetailSheet open onClose={() => setSelected(null)} title={record.name} description={definition.page}>
      <StatusBadge status={record.status} />
      <DetailList items={[{ label: definition.referenceLabel, value: record.reference }, { label: definition.dateLabel, value: record.date }]} />
      {record.notes && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{record.notes}</p>}
      <Button variant="outline" onClick={() => { setError(""); setEditing(record) }}>Edit record</Button>
    </DetailSheet>}
    <FormDialog open={!!editing} onClose={() => setEditing(null)} title={existing ? "Edit record" : "New record"} description={definition.description}>
      {editing && <form onSubmit={submit} className="flex flex-col gap-4">
        <FormField label={definition.nameLabel} htmlFor="register-name"><Input id="register-name" name="name" required defaultValue={existing?.name} /></FormField>
        <FormField label={definition.referenceLabel} htmlFor="register-reference"><Input id="register-reference" name="reference" required defaultValue={existing?.reference} /></FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={definition.dateLabel} htmlFor="register-date"><Input id="register-date" name="date" type="date" required defaultValue={existing?.date ?? today()} /></FormField>
          <FormField label="Status" htmlFor="register-status"><select id="register-status" name="status" className={selectClass} defaultValue={existing?.status ?? definition.statuses[0]}>
            {definition.statuses.map((status) => <option key={status}>{status}</option>)}
          </select></FormField>
        </div>
        <FormField label="Notes" htmlFor="register-notes"><Textarea id="register-notes" name="notes" defaultValue={existing?.notes} /></FormField>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit">Save record</Button>
      </form>}
    </FormDialog>
  </div>
}

