"use client"

import { useState, type FormEvent } from "react"
import { PlusIcon, TrashIcon } from "@phosphor-icons/react"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { numberPrefixes, journalSchema, money, nextId, today, type Journal, type Workspace } from "@/lib/operations-workspace"
import { PageHeading, StatStrip, Register, StatusBadge, DetailSheet, DetailList, FormDialog, FormField, selectClass } from "./register-ui"

type LineInput = { key: number, account: string, side: "Debit" | "Credit", amount: string }

function JournalForm({ existing, onSaved }: { existing?: Journal, onSaved: () => void }) {
  const { workspace, update } = useOperationsWorkspace()
  const [lines, setLines] = useState<LineInput[]>(existing
    ? existing.lines.map((line, key) => ({ ...line, key, amount: String(line.amount) }))
    : [{ key: 0, account: "", side: "Debit", amount: "" }, { key: 1, account: "", side: "Credit", amount: "" }])
  const [error, setError] = useState("")
  const debit = lines.filter((line) => line.side === "Debit").reduce((sum, line) => sum + (Number(line.amount) || 0), 0)
  const credit = lines.filter((line) => line.side === "Credit").reduce((sum, line) => sum + (Number(line.amount) || 0), 0)
  function change(key: number, changes: Partial<LineInput>) {
    setLines((current) => current.map((line) => line.key === key ? { ...line, ...changes } : line))
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const submitter = event.nativeEvent instanceof SubmitEvent ? event.nativeEvent.submitter : null
    const form = new FormData(event.currentTarget, submitter)
    const result = journalSchema.safeParse({
      id: existing?.id ?? nextId(numberPrefixes.journal, workspace.journals.map((item) => item.id)),
      date: form.get("date"), memo: String(form.get("memo") ?? "").trim(), status: form.get("status"),
      reversalOf: "", lines: lines.map((line) => ({ account: line.account, side: line.side, amount: Number(line.amount) })),
    })
    if (!result.success) { setError("Complete every line. Posted entries must have equal debits and credits."); return }
    update((state) => ({ ...state, journals: existing
      ? state.journals.map((item) => item.id === existing.id ? result.data : item)
      : [result.data, ...state.journals] }))
    onSaved()
  }
  return <form onSubmit={submit} className="flex flex-col gap-4">
    <FormField label="Entry date" htmlFor="journal-date"><Input id="journal-date" name="date" type="date" required defaultValue={existing?.date ?? today()} /></FormField>
    <FormField label="Description" htmlFor="journal-memo"><Input id="journal-memo" name="memo" required defaultValue={existing?.memo} placeholder="Describe the transaction" /></FormField>
    <div className="space-y-3">
      <h3 className="font-semibold">Journal lines</h3>
      {lines.map((line, index) => <div key={line.key} className="grid grid-cols-[minmax(0,1fr)_5rem_6rem_auto] items-end gap-2">
        <FormField label={index === 0 ? "Account" : "Account " + (index + 1)} htmlFor={"account-" + line.key}>
          <select id={"account-" + line.key} required className={selectClass} value={line.account} onChange={(event) => change(line.key, { account: event.target.value })}>
            <option value="">Select</option>{workspace.accounts.map((account) => <option key={account.id} value={account.id}>{account.id} · {account.name}</option>)}
          </select>
        </FormField>
        <FormField label="Side" htmlFor={"side-" + line.key}><select id={"side-" + line.key} className={selectClass} value={line.side}
          onChange={(event) => change(line.key, { side: event.target.value === "Debit" ? "Debit" : "Credit" })}><option>Debit</option><option>Credit</option></select></FormField>
        <FormField label="PKR" htmlFor={"amount-" + line.key}><Input id={"amount-" + line.key} type="number" min="0.01" step="0.01" required value={line.amount} onChange={(event) => change(line.key, { amount: event.target.value })} /></FormField>
        <Button type="button" variant="ghost" size="icon" disabled={lines.length <= 2} aria-label={"Remove line " + (index + 1)} onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))}><TrashIcon /></Button>
      </div>)}
      <Button type="button" variant="outline" size="sm" onClick={() => setLines((current) => [...current, { key: Math.max(...current.map((line) => line.key)) + 1, account: "", side: "Debit", amount: "" }])}><PlusIcon /> Add line</Button>
    </div>
    <DetailList items={[{ label: "Debits", value: money(debit) }, { label: "Credits", value: money(credit) }, { label: "Difference", value: money(debit - credit) }]} />
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex justify-end gap-2"><Button type="submit" name="status" value="Draft" variant="outline">Save draft</Button>
      <Button type="submit" name="status" value="Posted" disabled={Math.round(debit * 100) !== Math.round(credit * 100)}>Post entry</Button></div>
  </form>
}

export function JournalsPage() {
  const { workspace, update } = useOperationsWorkspace()
  const [selected, setSelected] = useState<string | null>(null)
  const [editing, setEditing] = useState<Journal | "new" | null>(null)
  const journal = workspace.journals.find((item) => item.id === selected)
  const reversed = journal && workspace.journals.some((item) => item.reversalOf === journal.id)
  function post(item: Journal) {
    const result = journalSchema.safeParse({ ...item, status: "Posted" })
    if (!result.success) return
    update((state) => ({ ...state, journals: state.journals.map((entry) => entry.id === item.id ? result.data : entry) }))
  }
  function reverse(item: Journal) {
    update((state) => ({ ...state, journals: [{
      id: nextId(numberPrefixes.journal, state.journals.map((entry) => entry.id)), date: today(), memo: "Reversal of " + item.id,
      status: "Posted", reversalOf: item.id, source: "",
      lines: item.lines.map((line) => ({ ...line, side: line.side === "Debit" ? "Credit" : "Debit" })),
    }, ...state.journals] }))
  }
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Journal Entries" description="Record balanced entries and review posted transactions."
      action={<Button onClick={() => setEditing("new")}><PlusIcon /> New entry</Button>} />
    <StatStrip items={[{ label: "Entries", value: String(workspace.journals.length) },
      { label: "Drafts", value: String(workspace.journals.filter((item) => item.status === "Draft").length) },
      { label: "Posted", value: String(workspace.journals.filter((item) => item.status === "Posted").length) }]} />
    <Register title="Journal register" rows={workspace.journals} searchText={(item) => [item.id, item.memo, item.date].join(" ")}
      statusOf={(item) => item.status} onSelect={(item) => setSelected(item.id)} columns={[
        { label: "Entry", value: (item) => item.id }, { label: "Date", value: (item) => item.date },
        { label: "Description", value: (item) => item.memo },
        { label: "Debits", value: (item) => money(item.lines.filter((line) => line.side === "Debit").reduce((sum, line) => sum + line.amount, 0)) },
        { label: "Status", value: (item) => <StatusBadge status={item.status} /> },
      ]} />
    {journal && !editing && <DetailSheet open onClose={() => setSelected(null)} title={journal.id} description="Journal entry">
      <StatusBadge status={journal.status} />
      <DetailList items={[{ label: "Date", value: journal.date }, { label: "Description", value: journal.memo },
        ...(journal.reversalOf ? [{ label: "Reverses", value: journal.reversalOf }] : [])]} />
      <div className="space-y-2"><h3 className="font-semibold">Lines</h3>
        <DetailList items={journal.lines.map((line, index) => ({ label: (index + 1) + ". " + (workspace.accounts.find((account) => account.id === line.account)?.name ?? line.account), value: line.side + " · " + money(line.amount) }))} />
      </div>
      {journal.status === "Draft" && <div className="flex gap-2"><Button variant="outline" onClick={() => setEditing(journal)}>Edit draft</Button>
        <Button disabled={!journalSchema.safeParse({ ...journal, status: "Posted" }).success} onClick={() => post(journal)}>Post entry</Button></div>}
      {journal.source && <p className="text-sm text-muted-foreground">Generated from {journal.source.split(":")[0]}.</p>}
      {journal.status === "Posted" && !reversed && !journal.source && <Button variant="outline" onClick={() => reverse(journal)}>Create reversal</Button>}
      {reversed && <p className="text-sm text-muted-foreground">A reversal has been recorded.</p>}
    </DetailSheet>}
    <FormDialog open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "New journal entry" : "Edit journal draft"}
      description="Enter the debit and credit lines for this transaction.">
      {editing && <JournalForm existing={editing === "new" ? undefined : editing} onSaved={() => setEditing(null)} />}
    </FormDialog>
  </div>
}

function accountBalances(workspace: Workspace, through: string) {
  const posted = workspace.journals.filter((journal) => journal.status === "Posted" && (!through || journal.date <= through))
  return workspace.accounts.map((account) => {
    let debit = 0, credit = 0
    for (const journal of posted) for (const line of journal.lines) {
      if (line.account === account.id) {
        if (line.side === "Debit") debit += line.amount
        else credit += line.amount
      }
    }
    return { ...account, debit, credit, balance: debit - credit }
  })
}

export function FinancialStatementPage({ profit = false, tax = false }: { profit?: boolean, tax?: boolean }) {
  const { workspace } = useOperationsWorkspace()
  const [through, setThrough] = useState("")
  const [selected, setSelected] = useState<string | null>(null)
  const all = accountBalances(workspace, through)
  const rows = all.filter((item) => (item.debit !== 0 || item.credit !== 0) &&
    (!tax || item.name === "Taxes Payable") && (!profit || ["revenue", "direct-costs", "operating-expenses"].includes(item.group)))
  const debit = rows.reduce((total, item) => total + item.debit, 0)
  const credit = rows.reduce((total, item) => total + item.credit, 0)
  const revenue = rows.filter((item) => item.group === "revenue").reduce((total, item) => total - item.balance, 0)
  const costs = rows.filter((item) => item.group !== "revenue").reduce((total, item) => total + item.balance, 0)
  const account = rows.find((item) => item.id === selected)
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={tax ? "Tax Payable" : profit ? "Profit & Loss" : "Trial Balance"} description="Balances calculated from posted journal entries." />
    <div className="max-w-56"><FormField label="Through date" htmlFor="statement-date"><Input id="statement-date" type="date" value={through} onChange={(event) => setThrough(event.target.value)} /></FormField></div>
    <StatStrip items={profit ? [{ label: "Revenue", value: money(revenue) }, { label: "Costs and expenses", value: money(costs) }, { label: "Net result", value: money(revenue - costs) }]
      : [{ label: "Debits", value: money(debit) }, { label: "Credits", value: money(credit) }, { label: "Difference", value: money(debit - credit) }]} />
    <Register title={profit ? "Income and expenses" : "Account balances"} rows={rows} searchText={(item) => [item.id, item.name, item.group].join(" ")}
      onSelect={(item) => setSelected(item.id)} columns={[
        { label: "Account", value: (item) => item.id }, { label: "Name", value: (item) => item.name },
        { label: "Debits", value: (item) => money(item.debit) }, { label: "Credits", value: (item) => money(item.credit) },
      ]} />
    {account && <DetailSheet open onClose={() => setSelected(null)} title={account.name} description={"Account " + account.id}>
      <DetailList items={[{ label: "Debits", value: money(account.debit) }, { label: "Credits", value: money(account.credit) }, { label: "Net debit balance", value: money(account.balance) }]} />
      <div className="space-y-2"><h3 className="font-semibold">Posted entries</h3>
        {workspace.journals.filter((journal) => journal.status === "Posted" && (!through || journal.date <= through) && journal.lines.some((line) => line.account === account.id))
          .map((journal) => <div key={journal.id} className="rounded-lg border p-3 text-sm"><p className="font-medium">{journal.id} · {journal.date}</p><p className="text-muted-foreground">{journal.memo}</p></div>)}
      </div>
    </DetailSheet>}
  </div>
}

