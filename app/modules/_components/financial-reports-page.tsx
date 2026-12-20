"use client"

import { useState } from "react"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { Input } from "@/components/ui/input"
import { money, type Workspace } from "@/lib/operations-workspace"
import { postedBalances, sumMoney } from "@/lib/operations-analytics"
import { PageHeading, StatStrip, Register, DetailSheet, DetailList, FormField, selectClass } from "./register-ui"

export function BalanceSheetPage() {
  const { workspace } = useOperationsWorkspace()
  const [through, setThrough] = useState("")
  const [selected, setSelected] = useState("")
  const balances = postedBalances(workspace, "", through).filter((item) => item.debit || item.credit)
  const assets = sumMoney(balances.filter((item) => item.group === "assets").map((item) => item.balance))
  const liabilities = sumMoney(balances.filter((item) => item.group === "liabilities").map((item) => -item.balance))
  const result = sumMoney(balances.filter((item) => ["revenue", "direct-costs", "operating-expenses"].includes(item.group)).map((item) => -item.balance))
  const rows = balances.filter((item) => item.group === "assets" || item.group === "liabilities")
  const account = rows.find((item) => item.id === selected)
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Balance Sheet" description="Posted asset and liability balances, including equity accounts and the accumulated result." />
    <div className="max-w-56"><FormField label="Through date" htmlFor="balance-through"><Input id="balance-through" type="date" value={through} onChange={(event) => setThrough(event.target.value)} /></FormField></div>
    <StatStrip items={[{ label: "Assets", value: money(assets) }, { label: "Liabilities and equity accounts", value: money(liabilities) },
      { label: "Accumulated result", value: money(result) }, { label: "Difference", value: money(sumMoney([assets, -liabilities, -result])) }]} />
    <Register title="Balance sheet accounts" rows={rows} searchText={(item) => item.id + " " + item.name}
      onSelect={(item) => setSelected(item.id)} columns={[{ label: "Code", value: (item) => item.id }, { label: "Account", value: (item) => item.name },
        { label: "Group", value: (item) => item.group === "assets" ? "Assets" : "Liabilities & equity" },
        { label: "Balance", value: (item) => money(item.group === "assets" ? item.balance : -item.balance) }]} />
    {account && <DetailSheet open onClose={() => setSelected("")} title={account.name} description={account.id}>
      <DetailList items={[{ label: "Debits", value: money(account.debit) }, { label: "Credits", value: money(account.credit) }]} />
    </DetailSheet>}
  </div>
}

function ledgerRows(workspace: Workspace, accounts: Workspace["accounts"], accountId: string, from: string, through: string) {
  const journals = workspace.journals.filter((item) => item.status === "Posted")
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
  const running = new Map<string, number>()
  return journals.flatMap((journal) => journal.lines.flatMap((line, index) => {
    const account = accounts.find((item) => item.id === line.account)
    if (!account || (accountId && account.id !== accountId) || (through && journal.date > through)) return []
    const balance = sumMoney([running.get(account.id) ?? 0, line.side === "Debit" ? line.amount : -line.amount])
    running.set(account.id, balance)
    if (from && journal.date < from) return []
    return [{ id: journal.id + "-" + index, journal: journal.id, date: journal.date, memo: journal.memo, account: account.name,
      debit: line.side === "Debit" ? line.amount : 0, credit: line.side === "Credit" ? line.amount : 0, balance }]
  }))
}

export function GeneralLedgerPage({ cash = false }: { cash?: boolean }) {
  const { workspace } = useOperationsWorkspace()
  const [accountId, setAccountId] = useState("")
  const [from, setFrom] = useState("")
  const [through, setThrough] = useState("")
  const [selected, setSelected] = useState("")
  const accounts = workspace.accounts.filter((item) => !cash || (item.group === "assets" && /cash|bank/i.test(item.name)))
  const rows = ledgerRows(workspace, accounts, accountId, from, through)
  const debit = sumMoney(rows.map((item) => item.debit))
  const credit = sumMoney(rows.map((item) => item.credit))
  const record = rows.find((item) => item.id === selected)
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title={cash ? "Cash Movement" : "General Ledger"} description={cash ? "Posted movements in cash and bank accounts." : "Posted journal lines with a running debit balance."} />
    <div className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-3">
      <FormField label="Account" htmlFor="ledger-account"><select id="ledger-account" className={selectClass} value={accountId} onChange={(event) => setAccountId(event.target.value)}>
        <option value="">All {cash ? "cash and bank accounts" : "accounts"}</option>{accounts.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.name}</option>)}
      </select></FormField>
      <FormField label="From" htmlFor="ledger-from"><Input id="ledger-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></FormField>
      <FormField label="Through" htmlFor="ledger-through"><Input id="ledger-through" type="date" min={from || undefined} value={through} onChange={(event) => setThrough(event.target.value)} /></FormField>
    </div>
    {from && through && from > through && <p role="alert" className="text-sm text-destructive">The end date must follow the start date.</p>}
    <StatStrip items={[{ label: cash ? "Inflows" : "Debits", value: money(debit) }, { label: cash ? "Outflows" : "Credits", value: money(credit) },
      { label: "Net movement", value: money(sumMoney([debit, -credit])) }]} />
    <Register title={cash ? "Cash and bank entries" : "Ledger entries"} rows={rows} searchText={(item) => [item.journal, item.memo, item.account, item.date].join(" ")}
      onSelect={(item) => setSelected(item.id)} columns={[{ label: "Date", value: (item) => item.date }, { label: "Journal", value: (item) => item.journal },
        { label: "Account", value: (item) => item.account }, { label: "Debit", value: (item) => item.debit ? money(item.debit) : "—" },
        { label: "Credit", value: (item) => item.credit ? money(item.credit) : "—" }, { label: "Running balance", value: (item) => money(item.balance) }]} />
    {record && <DetailSheet open onClose={() => setSelected("")} title={record.journal} description={record.memo}>
      <DetailList items={[{ label: "Date", value: record.date }, { label: "Account", value: record.account },
        { label: "Debit", value: money(record.debit) }, { label: "Credit", value: money(record.credit) }, { label: "Running balance", value: money(record.balance) }]} />
    </DetailSheet>}
  </div>
}
