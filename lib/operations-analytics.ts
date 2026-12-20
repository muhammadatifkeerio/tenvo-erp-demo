import { today, type Job, type Workspace } from "./operations-workspace"

/** Reporting uses integer minor units while aggregating to avoid rounding drift. */
export function sumMoney(values: number[]) {
  return values.reduce((total, value) => total + Math.round(value * 100), 0) / 100
}

export function jobFinancials(workspace: Workspace, job: Job) {
  const invoices = workspace.invoices.filter((item) => item.job === job.id && item.status !== "Draft")
  const expenses = workspace.expenses.filter((item) => item.job === job.id)
  const direct = sumMoney(expenses.filter((item) => item.kind === "Direct cost").map((item) => item.amount))
  const reimbursable = sumMoney(expenses.filter((item) => item.kind === "Reimbursable").map((item) => item.amount))
  const invoiced = sumMoney(invoices.map((item) => item.amount))
  const received = sumMoney(invoices.filter((item) => item.status === "Paid").map((item) => item.amount))
  const outstanding = sumMoney(invoices.filter((item) => item.status === "Issued").map((item) => item.amount))
  const advances = sumMoney(workspace.advances.filter((item) => item.job === job.id).map((item) => item.amount))
  const gross = sumMoney([job.fee, -direct])
  return { job, invoices, expenses, expected: job.fee, invoiced, received, outstanding, advances, direct, reimbursable,
    totalCost: sumMoney([direct, reimbursable]), gross, margin: job.fee ? gross / job.fee * 100 : null }
}

export function postedBalances(workspace: Workspace, from = "", through = "") {
  const journals = workspace.journals.filter((entry) => entry.status === "Posted" &&
    (!from || entry.date >= from) && (!through || entry.date <= through))
  return workspace.accounts.map((account) => {
    const lines = journals.flatMap((entry) => entry.lines.filter((line) => line.account === account.id))
    const debit = sumMoney(lines.filter((line) => line.side === "Debit").map((line) => line.amount))
    const credit = sumMoney(lines.filter((line) => line.side === "Credit").map((line) => line.amount))
    return { ...account, debit, credit, balance: sumMoney([debit, -credit]) }
  })
}

export function workspaceOverview(workspace: Workspace, from = "", through = "") {
  const inPeriod = (date: string) => (!from && !through) || Boolean(date && (!from || date >= from) && (!through || date <= through))
  const jobs = workspace.jobs.filter((job) => inPeriod(job.createdOn))
  const balances = postedBalances(workspace, from, through)
  const revenue = sumMoney(balances.filter((item) => item.group === "revenue").map((item) => -item.balance))
  const costs = sumMoney(balances.filter((item) => item.group === "direct-costs" || item.group === "operating-expenses").map((item) => item.balance))
  const cash = sumMoney(balances.filter((item) => item.group === "assets" && /cash|bank/i.test(item.name)).map((item) => item.balance))
  const invoices = workspace.invoices.filter((item) => item.status === "Issued")
  const overdue = invoices.filter((item) => item.due && item.due < today())
  const payable = workspace.bills.filter((item) => item.status === "Approved")
  const pendingDocs = jobs.filter((job) => job.status !== "Closed" && job.status !== "Delivered" && job.documents.length < 4)
  const months = new Map<string, { month: string, revenue: number, costs: number }>()
  for (const entry of workspace.journals.filter((item) => item.status === "Posted" && inPeriod(item.date))) {
    const month = entry.date.slice(0, 7)
    const row = months.get(month) ?? { month, revenue: 0, costs: 0 }
    for (const line of entry.lines) {
      const group = workspace.accounts.find((account) => account.id === line.account)?.group
      if (group === "revenue") row.revenue = sumMoney([row.revenue, line.side === "Credit" ? line.amount : -line.amount])
      if (group === "direct-costs" || group === "operating-expenses") row.costs = sumMoney([row.costs, line.side === "Debit" ? line.amount : -line.amount])
    }
    months.set(month, row)
  }
  const ports = Array.from(new Set(jobs.map((job) => job.port))).map((port) => ({ name: port, jobs: jobs.filter((job) => job.port === port).length }))
    .sort((a, b) => b.jobs - a.jobs)
  return { jobs, revenue, costs, cash, net: sumMoney([revenue, -costs]),
    active: jobs.filter((job) => job.status !== "Delivered" && job.status !== "Closed").length,
    completed: jobs.filter((job) => job.status === "Delivered" || job.status === "Closed").length,
    outstanding: sumMoney(invoices.map((item) => item.amount)), overdue: sumMoney(overdue.map((item) => item.amount)),
    payables: sumMoney(payable.map((item) => item.amount)), advances: sumMoney(workspace.advances.map((item) => item.amount)),
    pendingDocs, overdueCount: overdue.length, pendingBills: workspace.bills.filter((item) => item.status === "Pending").length,
    months: Array.from(months.values()).sort((a, b) => a.month.localeCompare(b.month)), ports }
}
