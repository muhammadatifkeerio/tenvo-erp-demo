"use client"

import { useState } from "react"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { Button } from "@/components/ui/button"
import { money, today } from "@/lib/operations-workspace"
import { PageHeading, StatStrip, Register, StatusBadge, DetailSheet, DetailList } from "./register-ui"

export function ReconciliationPage() {
  const { workspace, update } = useOperationsWorkspace()
  const [selected, setSelected] = useState<string | null>(null)
  const accounts = workspace.accounts.filter((account) => account.group === "assets" && /cash|bank/i.test(account.name))
  const rows = workspace.journals.filter((journal) => journal.status === "Posted").flatMap((journal) =>
    accounts.flatMap((account) => {
      const lines = journal.lines.filter((line) => line.account === account.id)
      if (!lines.length) return []
      const id = journal.id + ":" + account.id
      return [{
        id, journal: journal.id, account: account.id, name: account.name, date: journal.date, memo: journal.memo,
        debit: lines.filter((line) => line.side === "Debit").reduce((sum, line) => sum + line.amount, 0),
        credit: lines.filter((line) => line.side === "Credit").reduce((sum, line) => sum + line.amount, 0),
        status: workspace.reconciliations.some((item) => item.id === id) ? "Reconciled" : "Open",
      }]
    }))
  const entry = rows.find((row) => row.id === selected)
  function toggle(id: string, journal: string, account: string, reconciled: boolean) {
    update((state) => ({ ...state, reconciliations: reconciled
      ? state.reconciliations.filter((item) => item.id !== id)
      : [{ id, journal, account, date: today() }, ...state.reconciliations] }))
  }
  return <div className="flex min-w-0 flex-col gap-6 p-4 md:p-6">
    <PageHeading title="Bank Reconciliation" description="Review posted cash and bank entries against your statement and mark each verified entry." />
    <StatStrip items={[{ label: "Entries", value: String(rows.length) },
      { label: "Open", value: String(rows.filter((row) => row.status === "Open").length) },
      { label: "Reconciled", value: String(rows.filter((row) => row.status === "Reconciled").length) }]} />
    <Register title="Cash and bank entries" rows={rows} searchText={(row) => [row.journal, row.name, row.memo].join(" ")}
      statusOf={(row) => row.status} onSelect={(row) => setSelected(row.id)} columns={[
        { label: "Entry", value: (row) => row.journal }, { label: "Date", value: (row) => row.date },
        { label: "Account", value: (row) => row.name }, { label: "Debit", value: (row) => money(row.debit) },
        { label: "Credit", value: (row) => money(row.credit) }, { label: "Status", value: (row) => <StatusBadge status={row.status} /> },
      ]} />
    {entry && <DetailSheet open onClose={() => setSelected(null)} title={entry.journal} description="Reconciliation detail">
      <DetailList items={[{ label: "Account", value: entry.name }, { label: "Date", value: entry.date },
        { label: "Description", value: entry.memo }, { label: "Debit", value: money(entry.debit) },
        { label: "Credit", value: money(entry.credit) }, { label: "Status", value: entry.status }]} />
      <Button variant="outline" onClick={() => toggle(entry.id, entry.journal, entry.account, entry.status === "Reconciled")}>
        {entry.status === "Reconciled" ? "Reopen entry" : "Mark as reconciled"}
      </Button>
    </DetailSheet>}
  </div>
}
