"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { PlusIcon } from "@phosphor-icons/react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { numberPrefixes, billSchema, expenseSchema, invoiceSchema, expenseCategories, money, nextId, today, recordAdvance, setInvoiceStatus, setBillStatus, type Bill, type Expense, type Invoice, type Job } from "@/lib/operations-workspace"
import { modulePath } from "@/lib/erp-navigation"
import { PageHeading, StatStrip, Register, StatusBadge, DetailSheet, DetailList, FormDialog, FormField, selectClass } from "./register-ui"

function JobSelect({ value, onChange }: { value: string, onChange: (value: string) => void }) {
  const { workspace } = useOperationsWorkspace()
  return <FormField label="Job" htmlFor="record-job"><select id="record-job" name="job" className={selectClass} value={value} onChange={(event) => onChange(event.target.value)}>
    {workspace.jobs.map((job) => <option key={job.id} value={job.id}>{job.id} · {job.client}</option>)}
  </select></FormField>
}

function RecordForm({ kind, onSaved }: { kind: "invoice" | "expense" | "bill" | "advance", onSaved: () => void }) {
  const { workspace, update } = useOperationsWorkspace()
  const [jobId, setJobId] = useState(workspace.jobs[0]?.id ?? "")
  const [error, setError] = useState("")
  const job = workspace.jobs.find((item) => item.id === jobId)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const amount = Number(form.get("amount"))
    const date = String(form.get("date") ?? "")
    if (!job || !Number.isFinite(amount) || amount <= 0 || !date) { setError("Select a job and enter a positive amount and date."); return }
    if (kind === "invoice") {
      const result = invoiceSchema.safeParse({ id: nextId(numberPrefixes.invoice, workspace.invoices.map((item) => item.id)), job: jobId, amount, status: "Draft", due: date })
      if (!result.success) { setError("Check the invoice details."); return }
      update((state) => ({ ...state, invoices: [result.data, ...state.invoices] }))
    } else if (kind === "expense") {
      const result = expenseSchema.safeParse({ id: nextId(numberPrefixes.expense, workspace.expenses.map((item) => item.id)), job: jobId, amount, date,
        vendor: String(form.get("vendor") ?? "").trim(), category: form.get("category"), kind: form.get("kind") })
      if (!result.success) { setError("Enter a vendor and complete the expense details."); return }
      update((state) => ({ ...state, expenses: [result.data, ...state.expenses] }))
    } else if (kind === "bill") {
      const result = billSchema.safeParse({ id: nextId(numberPrefixes.bill, workspace.bills.map((item) => item.id)), job: jobId, amount, date,
        vendor: String(form.get("vendor") ?? "").trim(), status: "Pending", account: "" })
      if (!result.success) { setError("Enter a vendor and complete the bill details."); return }
      update((state) => ({ ...state, bills: [result.data, ...state.bills] }))
    } else {
      update((state) => recordAdvance(state, jobId, amount, date))
    }
    onSaved()
  }
  return <form onSubmit={submit} className="flex flex-col gap-4">
    <JobSelect value={jobId} onChange={setJobId} />
    {(kind === "expense" || kind === "bill") && <FormField label="Vendor" htmlFor="record-vendor"><Input id="record-vendor" name="vendor" list="vendor-names" required placeholder="Vendor name" />
      <datalist id="vendor-names">{Array.from(new Set([...workspace.parties.filter((item) => item.kind === "Vendor").map((item) => item.name),
        ...workspace.bills.map((item) => item.vendor), ...workspace.expenses.map((item) => item.vendor)]))
        .map((name) => <option key={name} value={name} />)}</datalist></FormField>}
    {kind === "expense" && <>
      <FormField label="Category" htmlFor="record-category"><select id="record-category" name="category" className={selectClass}>{expenseCategories.map((item) => <option key={item}>{item}</option>)}</select></FormField>
      <FormField label="Cost treatment" htmlFor="record-kind"><select id="record-kind" name="kind" className={selectClass}><option>Reimbursable</option><option>Direct cost</option></select></FormField>
    </>}
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label="Amount (PKR)" htmlFor="record-amount"><Input key={kind === "invoice" ? jobId : kind} id="record-amount" name="amount" type="number" min="0.01" step="0.01" required defaultValue={kind === "invoice" ? job?.fee : undefined} /></FormField>
      <FormField label={kind === "invoice" ? "Due date" : "Record date"} htmlFor="record-date"><Input id="record-date" name="date" type="date" required defaultValue={today()} /></FormField>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex justify-end"><Button type="submit">Save {kind}</Button></div>
  </form>
}

function AddRecord({ kind, label }: { kind: "invoice" | "expense" | "bill" | "advance", label: string }) {
  const [open, setOpen] = useState(false)
  return <>
    <Button onClick={() => setOpen(true)}><PlusIcon /> {label}</Button>
    <FormDialog open={open} onClose={() => setOpen(false)} title={label} description="Save this record to the current workspace.">
      {open && <RecordForm kind={kind} onSaved={() => setOpen(false)} />}
    </FormDialog>
  </>
}

function jobLabel(jobs: Job[], id: string) { return jobs.find((job) => job.id === id)?.client ?? "Unassigned" }
function sum<T>(items: T[], value: (item: T) => number) { return items.reduce((total, item) => total + value(item), 0) }

export function InvoicesPage() {
  const { workspace, update } = useOperationsWorkspace()
  const [selected, setSelected] = useState<string | null>(null)
  const invoice = workspace.invoices.find((item) => item.id === selected)
  function changeStatus(record: Invoice, status: Invoice["status"]) {
    update((state) => setInvoiceStatus(state, record, status))
  }
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Invoices" description="Review service invoices and track their billing status." action={<AddRecord kind="invoice" label="New invoice" />} />
    <StatStrip items={[
      { label: "Invoice count", value: String(workspace.invoices.length) },
      { label: "Drafts", value: String(workspace.invoices.filter((item) => item.status === "Draft").length) },
      { label: "Outstanding", value: money(sum(workspace.invoices.filter((item) => item.status === "Issued"), (item) => item.amount)) },
      { label: "Paid", value: money(sum(workspace.invoices.filter((item) => item.status === "Paid"), (item) => item.amount)) },
    ]} />
    <Register title="Invoice register" rows={workspace.invoices} searchText={(item) => [item.id, item.job, jobLabel(workspace.jobs, item.job)].join(" ")}
      statusOf={(item) => item.status} onSelect={(item) => setSelected(item.id)} columns={[
        { label: "Invoice", value: (item) => item.id }, { label: "Client", value: (item) => jobLabel(workspace.jobs, item.job) },
        { label: "Job", value: (item) => item.job }, { label: "Due date", value: (item) => item.due },
        { label: "Amount", value: (item) => money(item.amount) }, { label: "Status", value: (item) => <StatusBadge status={item.status} /> },
      ]} />
    {invoice && <DetailSheet open onClose={() => setSelected(null)} title={invoice.id} description="Service invoice">
      <StatusBadge status={invoice.status} />
      <DetailList items={[{ label: "Client", value: jobLabel(workspace.jobs, invoice.job) }, { label: "Job", value: invoice.job }, { label: "Due date", value: invoice.due }, { label: "Amount", value: money(invoice.amount) }]} />
      {invoice.status === "Draft" && <Button onClick={() => changeStatus(invoice, "Issued")}>Issue invoice</Button>}
      {invoice.status === "Issued" && <Button onClick={() => changeStatus(invoice, "Paid")}>Mark as paid</Button>}
    </DetailSheet>}
  </div>
}

export function ExpensesPage({ category }: { category?: string }) {
  const { workspace } = useOperationsWorkspace()
  const [selected, setSelected] = useState<Expense | null>(null)
  const rows = workspace.expenses.filter((item) => !category || item.category === category)
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={category ?? "Reimbursable Expenses"} description="Track job-linked charges and distinguish client reimbursements from direct costs." action={<AddRecord kind="expense" label="Record expense" />} />
    <StatStrip items={[
      { label: "Records", value: String(rows.length) },
      { label: "Reimbursable", value: money(sum(rows.filter((item) => item.kind === "Reimbursable"), (item) => item.amount)) },
      { label: "Direct costs", value: money(sum(rows.filter((item) => item.kind === "Direct cost"), (item) => item.amount)) },
      { label: "Total charges", value: money(sum(rows, (item) => item.amount)) },
    ]} />
    <Register title="Expense register" rows={rows} searchText={(item) => [item.id, item.job, item.vendor, item.category].join(" ")}
      statusOf={(item) => item.kind} onSelect={setSelected} columns={[
        { label: "Expense", value: (item) => item.id }, { label: "Job", value: (item) => item.job },
        { label: "Category", value: (item) => item.category }, { label: "Vendor", value: (item) => item.vendor },
        { label: "Amount", value: (item) => money(item.amount) }, { label: "Treatment", value: (item) => <StatusBadge status={item.kind} /> },
      ]} />
    {selected && <DetailSheet open onClose={() => setSelected(null)} title={selected.id} description="Job expense">
      <DetailList items={[{ label: "Job", value: selected.job }, { label: "Vendor", value: selected.vendor }, { label: "Category", value: selected.category },
        { label: "Treatment", value: selected.kind }, { label: "Date", value: selected.date }, { label: "Amount", value: money(selected.amount) }]} />
    </DetailSheet>}
  </div>
}

export function BillsPage({ view = "Bills" }: { view?: "Bills" | "Payments" | "Supplier Ledger" | "Aging Report" }) {
  const { workspace, update } = useOperationsWorkspace()
  const [selected, setSelected] = useState<string | null>(null)
  const [costAccount, setCostAccount] = useState("")
  const bill = workspace.bills.find((item) => item.id === selected)
  const rows = workspace.bills.filter((item) => view === "Payments" ? item.status === "Paid" : view === "Aging Report" ? item.status !== "Paid" : true)
  function changeStatus(record: Bill, status: Bill["status"]) {
    const account = costAccount || record.account
    if (!account) return
    update((state) => setBillStatus(state, record, status, account))
  }
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={view === "Bills" ? "Vendor Bills" : view} description="Review supplier charges and their payment status."
      action={view === "Bills" ? <AddRecord kind="bill" label="New bill" /> :
        <Link className={buttonVariants({ variant: "outline" })} href={modulePath("payables", "Bills")}>Open bills</Link>} />
    <StatStrip items={[
      { label: "Bills", value: String(workspace.bills.length) },
      { label: "Pending approval", value: money(sum(workspace.bills.filter((item) => item.status === "Pending"), (item) => item.amount)) },
      { label: "Approved", value: money(sum(workspace.bills.filter((item) => item.status === "Approved"), (item) => item.amount)) },
      { label: "Paid", value: money(sum(workspace.bills.filter((item) => item.status === "Paid"), (item) => item.amount)) },
    ]} />
    <Register title={view === "Bills" ? "Vendor bill register" : view} rows={rows} searchText={(item) => [item.id, item.job, item.vendor].join(" ")}
      statusOf={(item) => item.status} onSelect={(item) => { setCostAccount(item.account); setSelected(item.id) }} columns={[
        { label: "Bill", value: (item) => item.id }, { label: "Vendor", value: (item) => item.vendor }, { label: "Job", value: (item) => item.job },
        { label: "Date", value: (item) => item.date }, { label: "Amount", value: (item) => money(item.amount) }, { label: "Status", value: (item) => <StatusBadge status={item.status} /> },
      ]} />
    {bill && <DetailSheet open onClose={() => setSelected(null)} title={bill.id} description="Vendor bill">
      <StatusBadge status={bill.status} />
      <DetailList items={[{ label: "Vendor", value: bill.vendor }, { label: "Job", value: bill.job }, { label: "Date", value: bill.date }, { label: "Amount", value: money(bill.amount) }]} />
      {bill.status === "Pending" && <>
        <FormField label="Cost account" htmlFor="bill-cost-account">
          <select id="bill-cost-account" className={selectClass} value={costAccount} onChange={(event) => setCostAccount(event.target.value)}>
            <option value="">Select account</option>
            {workspace.accounts.filter((account) => account.group === "direct-costs" || account.group === "operating-expenses")
              .map((account) => <option key={account.id} value={account.id}>{account.id} · {account.name}</option>)}
          </select>
        </FormField>
        <Button disabled={!costAccount} onClick={() => changeStatus(bill, "Approved")}>Approve bill</Button>
      </>}
      {bill.status === "Approved" && <Button onClick={() => changeStatus(bill, "Paid")}>Mark as paid</Button>}
    </DetailSheet>}
  </div>
}

type LedgerRow = { id: string, job: string, client: string, type: string, debit: number, credit: number }
export function LedgerPage({ receipts = false }: { receipts?: boolean }) {
  const { workspace } = useOperationsWorkspace()
  const [selected, setSelected] = useState<LedgerRow | null>(null)
  const rows: LedgerRow[] = [
    ...workspace.invoices.filter((item) => item.status !== "Draft").map((item) => ({
      id: item.id, job: item.job, client: jobLabel(workspace.jobs, item.job), type: receipts ? "Invoice payment" : "Invoice",
      debit: receipts ? 0 : item.amount, credit: item.status === "Paid" ? item.amount : 0,
    })).filter((item) => !receipts || item.credit > 0),
    ...workspace.advances.map((item) => ({ id: item.id, job: item.job, client: jobLabel(workspace.jobs, item.job), type: "Advance", debit: 0, credit: item.amount })),
  ]
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={receipts ? "Receipts" : "Client Ledger"} description={receipts ? "Review payments and advances received from clients." : "Review posted service invoices and client advances by job."}
      action={<AddRecord kind="advance" label="Record advance" />} />
    <StatStrip items={[
      { label: "Posted charges", value: money(sum(rows, (item) => item.debit)) },
      { label: "Credits", value: money(sum(rows, (item) => item.credit)) },
      { label: "Net balance", value: money(sum(rows, (item) => item.debit - item.credit)) },
      { label: "Clients", value: String(new Set(rows.map((item) => item.client)).size) },
    ]} />
    <Register title="Ledger entries" rows={rows} searchText={(item) => [item.id, item.job, item.client, item.type].join(" ")}
      onSelect={setSelected} columns={[
        { label: "Reference", value: (item) => item.id }, { label: "Client", value: (item) => item.client }, { label: "Job", value: (item) => item.job },
        { label: "Type", value: (item) => item.type }, { label: "Debit", value: (item) => item.debit ? money(item.debit) : "—" },
        { label: "Credit", value: (item) => item.credit ? money(item.credit) : "—" },
      ]} />
    {selected && <DetailSheet open onClose={() => setSelected(null)} title={selected.id} description="Ledger entry">
      <DetailList items={[{ label: "Client", value: selected.client }, { label: "Job", value: selected.job }, { label: "Type", value: selected.type },
        { label: "Debit", value: money(selected.debit) }, { label: "Credit", value: money(selected.credit) }]} />
    </DetailSheet>}
  </div>
}

export function AdvancesPage() {
  const { workspace } = useOperationsWorkspace()
  const [selected, setSelected] = useState<string | null>(null)
  const advance = workspace.advances.find((item) => item.id === selected)
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Client Advances" description="Track funds received against individual consignments."
      action={<AddRecord kind="advance" label="Record advance" />} />
    <StatStrip items={[
      { label: "Advances", value: String(workspace.advances.length) },
      { label: "Total received", value: money(sum(workspace.advances, (item) => item.amount)) },
    ]} />
    <Register title="Advance register" rows={workspace.advances} searchText={(item) => [item.id, item.job, jobLabel(workspace.jobs, item.job)].join(" ")}
      onSelect={(item) => setSelected(item.id)} columns={[
        { label: "Reference", value: (item) => item.id }, { label: "Client", value: (item) => jobLabel(workspace.jobs, item.job) },
        { label: "Job", value: (item) => item.job }, { label: "Date", value: (item) => item.date },
        { label: "Amount", value: (item) => money(item.amount) },
      ]} />
    {advance && <DetailSheet open onClose={() => setSelected(null)} title={advance.id} description="Client advance">
      <DetailList items={[{ label: "Client", value: jobLabel(workspace.jobs, advance.job) }, { label: "Job", value: advance.job },
        { label: "Date", value: advance.date }, { label: "Amount", value: money(advance.amount) }]} />
    </DetailSheet>}
  </div>
}

type ProfitRow = { id: string, job: Job, direct: number, reimbursable: number, margin: number }
export function ProfitabilityPage() {
  const { workspace } = useOperationsWorkspace()
  const [selected, setSelected] = useState<ProfitRow | null>(null)
  const rows: ProfitRow[] = workspace.jobs.map((job) => {
    const expenses = workspace.expenses.filter((item) => item.job === job.id)
    const direct = sum(expenses.filter((item) => item.kind === "Direct cost"), (item) => item.amount)
    const reimbursable = sum(expenses.filter((item) => item.kind === "Reimbursable"), (item) => item.amount)
    return { id: job.id, job, direct, reimbursable, margin: job.fee - direct }
  })
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Job Profitability" description="Compare service fees with direct costs. Reimbursable charges are shown separately."
      action={<Link className={buttonVariants({ variant: "outline" })} href={modulePath("operations", "Job Tracking")}>Job tracking</Link>} />
    <StatStrip items={[
      { label: "Service fees", value: money(sum(rows, (item) => item.job.fee)) },
      { label: "Direct costs", value: money(sum(rows, (item) => item.direct)) },
      { label: "Estimated margin", value: money(sum(rows, (item) => item.margin)) },
      { label: "Reimbursable", value: money(sum(rows, (item) => item.reimbursable)) },
    ]} />
    <Register title="Job profitability register" rows={rows} searchText={(item) => [item.id, item.job.client, item.job.port].join(" ")}
      statusOf={(item) => item.job.status} onSelect={setSelected} columns={[
        { label: "Job", value: (item) => item.id }, { label: "Client", value: (item) => item.job.client },
        { label: "Service fee", value: (item) => money(item.job.fee) }, { label: "Direct costs", value: (item) => money(item.direct) },
        { label: "Estimated margin", value: (item) => money(item.margin) },
      ]} />
    {selected && <DetailSheet open onClose={() => setSelected(null)} title={selected.id} description="Job cost breakdown">
      <DetailList items={[{ label: "Client", value: selected.job.client }, { label: "Service fee", value: money(selected.job.fee) },
        { label: "Direct costs", value: money(selected.direct) }, { label: "Estimated margin", value: money(selected.margin) },
        { label: "Reimbursable charges", value: money(selected.reimbursable) }]} />
      <Button variant="outline" onClick={() => setSelected(null)}>Close breakdown</Button>
    </DetailSheet>}
  </div>
}

