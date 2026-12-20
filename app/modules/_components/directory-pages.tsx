"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { PlusIcon } from "@phosphor-icons/react"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { money, nextId, numberPrefixes, partySchema } from "@/lib/operations-workspace"
import { modulePath } from "@/lib/erp-navigation"
import { PageHeading, StatStrip, Register, DetailSheet, DetailList, FormDialog, FormField } from "./register-ui"

type DirectoryRow = { id: string, name: string, jobs: string[], charges: number }
export function DirectoryPage({ vendors = false }: { vendors?: boolean }) {
  const { workspace, update } = useOperationsWorkspace()
  const [selectedName, setSelectedName] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState("")
  const kind = vendors ? "Vendor" : "Client"
  const entries = new Map<string, DirectoryRow>()
  for (const party of workspace.parties.filter((item) => item.kind === kind)) {
    entries.set(party.name, { id: party.name, name: party.name, jobs: [], charges: 0 })
  }
  if (vendors) {
    for (const bill of workspace.bills) {
      const entry = entries.get(bill.vendor) ?? { id: bill.vendor, name: bill.vendor, jobs: [], charges: 0 }
      if (!entry.jobs.includes(bill.job)) entry.jobs.push(bill.job)
      entry.charges += bill.amount
      entries.set(bill.vendor, entry)
    }
    for (const expense of workspace.expenses) {
      const entry = entries.get(expense.vendor) ?? { id: expense.vendor, name: expense.vendor, jobs: [], charges: 0 }
      if (!entry.jobs.includes(expense.job)) entry.jobs.push(expense.job)
      entries.set(expense.vendor, entry)
    }
  } else {
    for (const job of workspace.jobs) {
      const entry = entries.get(job.client) ?? { id: job.client, name: job.client, jobs: [], charges: 0 }
      entry.jobs.push(job.id)
      entry.charges += workspace.invoices.filter((invoice) => invoice.job === job.id && invoice.status !== "Draft").reduce((total, invoice) => total + invoice.amount, 0)
      entries.set(job.client, entry)
    }
  }
  const rows = Array.from(entries.values())
  const selected = rows.find((item) => item.name === selectedName)
  const profile = workspace.parties.find((item) => item.kind === kind && item.name === selectedName)
  const title = vendors ? "Vendors" : "Clients"
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (key: string) => String(form.get(key) ?? "").trim()
    const name = value("name")
    if (rows.some((item) => item.name.toLowerCase() === name.toLowerCase() && item.name !== editing)) {
      setError("A record with this name already exists."); return
    }
    const previous = workspace.parties.find((item) => item.kind === kind && item.name === editing)
    const result = partySchema.safeParse({
      id: previous?.id ?? nextId(numberPrefixes.party, workspace.parties.map((item) => item.id)),
      kind, name, contact: value("contact"), email: value("email"), phone: value("phone"), address: value("address"),
    })
    if (!result.success) { setError("Enter a name."); return }
    update((state) => ({
      ...state,
      parties: [...state.parties.filter((item) => item.id !== result.data.id), result.data],
      jobs: !vendors && editing ? state.jobs.map((item) => item.client === editing ? { ...item, client: name } : item) : state.jobs,
      bills: vendors && editing ? state.bills.map((item) => item.vendor === editing ? { ...item, vendor: name } : item) : state.bills,
      expenses: vendors && editing ? state.expenses.map((item) => item.vendor === editing ? { ...item, vendor: name } : item) : state.expenses,
    }))
    if (selectedName === editing) setSelectedName(name)
    setEditing(null); setError("")
  }
  const editingProfile = workspace.parties.find((item) => item.kind === kind && item.name === editing)
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={title} description={vendors ? "Review suppliers associated with bills and job expenses." : "Review clients and their linked consignments and invoices."}
      action={<Button onClick={() => { setError(""); setEditing("") }}><PlusIcon /> New {kind.toLowerCase()}</Button>} />
    <StatStrip items={[{ label: title, value: String(rows.length) }, { label: vendors ? "Bill value" : "Posted invoices", value: money(rows.reduce((total, item) => total + item.charges, 0)) }]} />
    <Register title={title + " register"} rows={rows} searchText={(item) => [item.name, ...item.jobs].join(" ")} onSelect={(item) => setSelectedName(item.name)}
      columns={[{ label: "Name", value: (item) => item.name }, { label: "Linked jobs", value: (item) => item.jobs.length },
        { label: vendors ? "Bill value" : "Posted invoices", value: (item) => money(item.charges) }]} />
    {selected && editing === null && <DetailSheet open onClose={() => setSelectedName(null)} title={selected.name} description={vendors ? "Vendor activity" : "Client activity"}>
      <DetailList items={[{ label: "Linked jobs", value: selected.jobs.length }, { label: vendors ? "Bill value" : "Posted invoices", value: money(selected.charges) }]} />
      <DetailList items={[{ label: "Contact", value: profile?.contact }, { label: "Email", value: profile?.email }, { label: "Phone", value: profile?.phone }, { label: "Address", value: profile?.address }]} />
      <div className="space-y-2"><h3 className="font-semibold">Job references</h3><ul className="divide-y rounded-lg border">
        {selected.jobs.map((id) => <li key={id} className="px-3 py-2 text-sm">{id}</li>)}
      </ul></div>
      <Link className={buttonVariants({ variant: "outline" })} href={modulePath(vendors ? "payables" : "clients", vendors ? "Bills" : "Client Ledger")}>Open {vendors ? "bills" : "client ledger"}</Link>
      <Button variant="outline" onClick={() => { setError(""); setEditing(selected.name) }}>Edit {kind.toLowerCase()}</Button>
    </DetailSheet>}
    <FormDialog open={editing !== null} onClose={() => setEditing(null)} title={editing ? "Edit " + kind.toLowerCase() : "New " + kind.toLowerCase()} description="Maintain directory contact details.">
      {editing !== null && <form onSubmit={save} className="space-y-4">
        {(["name", "contact", "email", "phone"] as const).map((field) => <FormField key={field} label={field[0].toUpperCase() + field.slice(1)} htmlFor={"party-" + field}>
          <Input id={"party-" + field} name={field} required={field === "name"} type={field === "email" ? "email" : field === "phone" ? "tel" : "text"}
            defaultValue={field === "name" ? editing : editingProfile?.[field] ?? ""} />
        </FormField>)}
        <FormField label="Address" htmlFor="party-address"><Textarea id="party-address" name="address" defaultValue={editingProfile?.address} /></FormField>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end"><Button type="submit">Save {kind.toLowerCase()}</Button></div>
      </form>}
    </FormDialog>
  </div>
}

