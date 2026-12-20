import { z } from "zod"
import { operations } from "@/app/dashboard/operations-data"
import { modules } from "@/lib/erp-navigation"
import { registerRecordSchema } from "@/lib/operations-registers"

/**
 * SOT_KEYWORDS: operations-workspace, consignment, billing
 * Owns the operations contracts and seed data. Module views share these records through
 * OperationsWorkspaceProvider. Extend the schema and seed together when adding a workflow.
 */
export const jobStatuses = ["New", "Documents Pending", "In Clearance", "Customs Exam", "Delivered", "Closed"] as const
export const documentTypes = ["Bill of lading", "Commercial invoice", "Packing list", "Goods declaration"] as const
export const shipmentSchema = z.object({
  shipper: z.string().default(""), consignee: z.string().default(""), carrier: z.string().default(""),
  vessel: z.string().default(""), voyage: z.string().default(""), container: z.string().default(""),
  cargo: z.string().default(""), destination: z.string().default(""), assignee: z.string().default(""),
  deliveryOrder: z.string().default(""), due: z.string().default(""),
  milestones: z.array(z.object({ name: z.string().min(1), date: z.string().min(1) })).default([]),
}).prefault({})
export const documentRecordSchema = z.object({
  id: z.string().min(1), job: z.string().min(1), title: z.string().min(1),
  category: z.enum([...documentTypes, "Delivery order", "Certificate", "Other"]),
  status: z.enum(["Draft", "Pending", "Submitted", "Approved", "Rejected", "Completed"]),
  expiry: z.string().default(""), externalReference: z.string().default(""), notes: z.string().default(""),
  versions: z.array(z.object({ name: z.string(), type: z.string(), data: z.string(), date: z.string() })).default([]),
})
export const expenseCategories = ["Port & DO Charges", "Customs Duty", "Transport & Cartage", "Wharf Expenses", "Demurrage", "Adjustments"] as const
export const numberPrefixes = {
  job: "JOB", invoice: "INV", expense: "EXP", advance: "ADV", bill: "BILL", journal: "JRN", register: "REG", report: "RPT", party: "PTY", document: "DOC",
} as const

export const jobSchema = z.object({
  id: z.string().min(1),
  client: z.string().min(1),
  gd: z.string(),
  port: z.string().min(1),
  status: z.enum(jobStatuses),
  fee: z.number().nonnegative(),
  bl: z.string(),
  direction: z.enum(["Import", "Export"]),
  notes: z.string(),
  createdOn: z.string().default(""),
  documents: z.array(z.enum(documentTypes)),
  shipment: shipmentSchema,
})
export const invoiceSchema = z.object({
  id: z.string(), job: z.string(), amount: z.number().nonnegative(),
  status: z.enum(["Draft", "Issued", "Paid"]), due: z.string(),
})
export const expenseSchema = z.object({
  id: z.string(), job: z.string(), category: z.enum(expenseCategories),
  amount: z.number().positive(), vendor: z.string().min(1),
  kind: z.enum(["Reimbursable", "Direct cost"]), date: z.string(),
})
export const advanceSchema = z.object({ id: z.string(), job: z.string(), amount: z.number().positive(), date: z.string() })
export const billSchema = z.object({
  id: z.string(), job: z.string(), vendor: z.string(), amount: z.number().positive(),
  status: z.enum(["Pending", "Approved", "Paid"]), date: z.string(), account: z.string().default(""),
  due: z.string().optional(), expense: z.string().optional(),
})
export const accountSchema = z.object({
  id: z.string().min(1), name: z.string().min(1),
  group: z.enum(["assets", "liabilities", "revenue", "direct-costs", "operating-expenses"]),
})
export const journalSchema = z.object({
  id: z.string().min(1), date: z.string().min(1), memo: z.string().min(1),
  status: z.enum(["Draft", "Posted"]), reversalOf: z.string(), source: z.string().default(""),
  lines: z.array(z.object({ account: z.string().min(1), side: z.enum(["Debit", "Credit"]), amount: z.number().positive() })).min(2),
}).superRefine((journal, context) => {
  const balance = journal.lines.reduce((sum, line) => sum + Math.round(line.amount * 100) * (line.side === "Debit" ? 1 : -1), 0)
  if (journal.status === "Posted" && balance !== 0) context.addIssue({ code: "custom", message: "Posted journals must balance." })
})
export const companySchema = z.object({
  id: z.literal("company"), name: z.string().min(1), address: z.string(),
  email: z.string(), phone: z.string(), taxReference: z.string(),
})
export const savedReportSchema = z.object({
  id: z.string().min(1), name: z.string().min(1),
  groupBy: z.enum(["Port", "Client", "Status"]), metric: z.enum(["Job count", "Service fees"]),
})
export const reconciliationSchema = z.object({
  id: z.string().min(1), journal: z.string().min(1), account: z.string().min(1), date: z.string().min(1),
})
export const partySchema = z.object({
  id: z.string().min(1), kind: z.enum(["Client", "Vendor"]), name: z.string().min(1),
  contact: z.string(), email: z.string(), phone: z.string(), address: z.string(),
  creditLimit: z.number().nonnegative().optional(), pricingNotes: z.string().optional(),
})
export const accountGroups = [
  { id: "assets", start: 1000 }, { id: "liabilities", start: 2000 },
  { id: "revenue", start: 4000 }, { id: "direct-costs", start: 5000 },
  { id: "operating-expenses", start: 6000 },
] as const
export const workspaceSchema = z.object({
  jobs: z.array(jobSchema), invoices: z.array(invoiceSchema), expenses: z.array(expenseSchema),
  advances: z.array(advanceSchema), bills: z.array(billSchema), accounts: z.array(accountSchema),
  journals: z.array(journalSchema).default([]), registers: z.array(registerRecordSchema).default([]),
  company: z.array(companySchema).max(1).default([]), savedReports: z.array(savedReportSchema).default([]),
  reconciliations: z.array(reconciliationSchema).default([]),
  parties: z.array(partySchema).default([]),
  documentRecords: z.array(documentRecordSchema).default([]),
}).superRefine((workspace, context) => {
  const jobIds = new Set(workspace.jobs.map((job) => job.id))
  for (const records of [workspace.jobs, workspace.invoices, workspace.expenses, workspace.advances, workspace.bills, workspace.accounts, workspace.journals, workspace.registers, workspace.company, workspace.savedReports, workspace.reconciliations, workspace.parties, workspace.documentRecords]) {
    if (new Set(records.map((record) => record.id)).size !== records.length) {
      context.addIssue({ code: "custom", message: "Record references must be unique." })
    }
  }
  if (workspace.documentRecords.some((record) => !jobIds.has(record.job))) {
    context.addIssue({ code: "custom", message: "Documents must reference an existing job." })
  }
  if (new Set(workspace.parties.map((party) => party.kind + ":" + party.name.toLowerCase())).size !== workspace.parties.length) {
    context.addIssue({ code: "custom", message: "Directory names must be unique within each type." })
  }
  for (const records of [workspace.invoices, workspace.expenses, workspace.advances, workspace.bills]) {
    if (records.some((record) => !jobIds.has(record.job))) {
      context.addIssue({ code: "custom", message: "Every financial record must reference an existing job." })
    }
  }
  const accountIds = new Set(workspace.accounts.map((account) => account.id))
  if (workspace.bills.some((bill) => bill.account && !accountIds.has(bill.account))) {
    context.addIssue({ code: "custom", message: "Bill cost accounts must exist in the chart." })
  }
  const allocated = workspace.bills.filter((bill) => bill.expense)
  if (new Set(allocated.map((bill) => bill.expense)).size !== allocated.length ||
    allocated.some((bill) => !workspace.expenses.some((expense) => expense.id === bill.expense &&
      expense.job === bill.job && expense.vendor === bill.vendor && expense.amount === bill.amount))) {
    context.addIssue({ code: "custom", message: "Bill allocations must reference a matching, unallocated expense." })
  }
  if (workspace.journals.some((journal) => journal.lines.some((line) => !accountIds.has(line.account)))) {
    context.addIssue({ code: "custom", message: "Every journal line must reference an existing account." })
  }
  if (workspace.reconciliations.some((item) => !workspace.journals.some((journal) =>
    journal.id === item.journal && journal.status === "Posted" && journal.lines.some((line) => line.account === item.account)))) {
    context.addIssue({ code: "custom", message: "Reconciliations must reference posted account entries." })
  }
})
export type Job = z.infer<typeof jobSchema>
export type Invoice = z.infer<typeof invoiceSchema>
export type Expense = z.infer<typeof expenseSchema>
export type Bill = z.infer<typeof billSchema>
export type Journal = z.infer<typeof journalSchema>
export type Workspace = z.infer<typeof workspaceSchema>
export type WorkspaceSnapshot = { workspace: Workspace, revision: number }
export type DocumentRecord = z.infer<typeof documentRecordSchema>

export function money(value: number) {
  return "PKR " + new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 }).format(value)
}

export function nextId(prefix: string, existing: string[]) {
  const numbers = existing.filter((id) => id.startsWith(prefix + "-")).map((id) => Number(id.slice(prefix.length + 1))).filter(Number.isFinite)
  return prefix + "-" + String(Math.max(0, ...numbers) + 1).padStart(4, "0")
}

export function today() {
  const date = new Date()
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-")
}

// Posting accounts follow the chart's canonical codes.
const postingAccounts = { cash: "1010", receivables: "1020", clientAdvances: "2020", agencyRevenue: "4010" } as const

function appendPosting(workspace: Workspace, source: string, memo: string, debit: string, credit: string, amount: number, date = today()) {
  if (workspace.journals.some((entry) => entry.source === source)) return workspace
  const entry: Journal = {
    id: nextId(numberPrefixes.journal, workspace.journals.map((item) => item.id)), date, memo, status: "Posted",
    reversalOf: "", source,
    lines: [{ account: debit, side: "Debit", amount }, { account: credit, side: "Credit", amount }],
  }
  return { ...workspace, journals: [entry, ...workspace.journals] }
}

export function setInvoiceStatus(workspace: Workspace, invoice: Invoice, status: Invoice["status"]): Workspace {
  let next = { ...workspace, invoices: workspace.invoices.map((item) => item.id === invoice.id ? { ...item, status } : item) }
  if (status === "Issued" || status === "Paid") {
    next = appendPosting(next, invoice.id + ":issue", "Service invoice " + invoice.id, postingAccounts.receivables, postingAccounts.agencyRevenue, invoice.amount)
  }
  if (status === "Paid") {
    next = appendPosting(next, invoice.id + ":payment", "Payment for " + invoice.id, postingAccounts.cash, postingAccounts.receivables, invoice.amount)
  }
  return next
}

export function recordAdvance(workspace: Workspace, job: string, amount: number, date: string): Workspace {
  const id = nextId(numberPrefixes.advance, workspace.advances.map((item) => item.id))
  const next = { ...workspace, advances: [{ id, job, amount, date }, ...workspace.advances] }
  return appendPosting(next, id + ":receipt", "Client advance " + id, postingAccounts.cash, postingAccounts.clientAdvances, amount, date)
}

export function setBillStatus(workspace: Workspace, bill: Bill, status: Bill["status"], account: string,
  allocation?: { expense: string } | { category: Expense["category"], kind: Expense["kind"] }): Workspace {
  let next = { ...workspace, bills: workspace.bills.map((item) => item.id === bill.id ? { ...item, status, account } : item) }
  if (status === "Approved" && allocation) {
    const expenseId = "expense" in allocation ? allocation.expense : nextId(numberPrefixes.expense, workspace.expenses.map((item) => item.id))
    if (!("expense" in allocation)) {
      next = { ...next, expenses: [{ id: expenseId, job: bill.job, vendor: bill.vendor, amount: bill.amount,
        date: bill.date, category: allocation.category, kind: allocation.kind }, ...next.expenses] }
    }
    next = { ...next, bills: next.bills.map((item) => item.id === bill.id ? { ...item, expense: expenseId } : item) }
  }
  if (status === "Approved" || status === "Paid") {
    next = appendPosting(next, bill.id + ":approval", "Vendor bill " + bill.id, account, "2010", bill.amount)
  }
  if (status === "Paid") {
    next = appendPosting(next, bill.id + ":payment", "Payment for " + bill.id, "2010", postingAccounts.cash, bill.amount)
  }
  return next
}

const jobs: Job[] = operations.consignments.map((item) => ({
  id: item.job, client: item.client, gd: item.gd, port: item.port,
  status: jobSchema.shape.status.parse(item.status),
  createdOn: "",
  shipment: shipmentSchema.parse({}),
  fee: Number(item.fee.replace(/[^0-9.]/g, "")),
  bl: "", direction: item.gd.includes("EXP") ? "Export" : "Import", notes: "",
  documents: item.status === "Documents Pending" ? ["Bill of lading"] : [...documentTypes],
}))

// Illustrative records for the operations workflow, linked to the dashboard's jobs.
export function createOperationsWorkspace(): Workspace {
  return {
    jobs: jobs.map((job) => ({ ...job, documents: [...job.documents] })),
    invoices: [
      { id: "INV-0001", job: jobs[0].id, amount: jobs[0].fee, status: "Issued", due: "2026-12-30" },
      { id: "INV-0002", job: jobs[2].id, amount: jobs[2].fee, status: "Paid", due: "2026-12-22" },
    ],
    expenses: [
      { id: "EXP-0001", job: jobs[0].id, category: "Port & DO Charges", amount: 18000, vendor: "QICT Terminal", kind: "Reimbursable", date: "2026-12-18" },
      { id: "EXP-0002", job: jobs[1].id, category: "Wharf Expenses", amount: 7500, vendor: "SAPT Terminal", kind: "Reimbursable", date: "2026-12-17" },
      { id: "EXP-0003", job: jobs[2].id, category: "Transport & Cartage", amount: 12000, vendor: "Port Transport", kind: "Direct cost", date: "2026-12-16" },
    ],
    advances: [{ id: "ADV-0001", job: jobs[0].id, amount: 15000, date: "2026-12-17" }],
    bills: [{ id: "BILL-0001", job: jobs[2].id, vendor: "Port Transport", amount: 12000, status: "Pending", date: "2026-12-16", account: "5030" }],
    accounts: accountGroups.flatMap((group) => {
      const accountModule = modules.find((item) => item.id === group.id)
      return (accountModule?.pages ?? []).map((name, index) => ({ id: String(group.start + (index + 1) * 10), name, group: group.id }))
    }),
    journals: [
      { id: "JRN-0001", date: "2026-12-18", memo: "Service invoice " + jobs[0].id, status: "Posted", reversalOf: "", source: "INV-0001:issue",
        lines: [{ account: "1020", side: "Debit", amount: jobs[0].fee }, { account: "4010", side: "Credit", amount: jobs[0].fee }] },
      { id: "JRN-0002", date: "2026-12-20", memo: "Service invoice " + jobs[2].id, status: "Posted", reversalOf: "", source: "INV-0002:issue",
        lines: [{ account: "1020", side: "Debit", amount: jobs[2].fee }, { account: "4010", side: "Credit", amount: jobs[2].fee }] },
      { id: "JRN-0003", date: "2026-12-22", memo: "Payment for INV-0002", status: "Posted", reversalOf: "", source: "INV-0002:payment",
        lines: [{ account: "1010", side: "Debit", amount: jobs[2].fee }, { account: "1020", side: "Credit", amount: jobs[2].fee }] },
      { id: "JRN-0004", date: "2026-12-17", memo: "Client advance ADV-0001", status: "Posted", reversalOf: "", source: "ADV-0001:receipt",
        lines: [{ account: "1010", side: "Debit", amount: 15000 }, { account: "2020", side: "Credit", amount: 15000 }] },
    ],
    registers: [],
    company: [{ id: "company", name: "Clearflow", address: "", email: "", phone: "", taxReference: "" }],
    savedReports: [],
    reconciliations: [],
    parties: [],
    documentRecords: [],
  }
}

