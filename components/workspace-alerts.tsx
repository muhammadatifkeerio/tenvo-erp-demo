"use client"

import { useState } from "react"
import Link from "next/link"
import { BellIcon, ArrowRightIcon } from "@phosphor-icons/react"
import { useOperationsWorkspace } from "@/components/operations-workspace-provider"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { modulePath } from "@/lib/erp-navigation"
import { today } from "@/lib/operations-workspace"

export function WorkspaceAlerts() {
  const { workspace } = useOperationsWorkspace()
  const [open, setOpen] = useState(false)
  const alerts = [
    { title: "Overdue invoices", count: workspace.invoices.filter((item) => item.status === "Issued" && item.due && item.due < today()).length, href: modulePath("reports", "Aging Analysis") },
    { title: "Bills awaiting approval", count: workspace.bills.filter((item) => item.status === "Pending").length, href: modulePath("payables", "Bills") },
    { title: "Open compliance alerts", count: workspace.registers.filter((item) => item.section === "compliance-alerts" && item.status !== "Resolved").length, href: modulePath("tax", "Compliance Alerts") },
    { title: "Expired documents", count: workspace.documentRecords.filter((item) => item.expiry && item.expiry < today()).length, href: modulePath("documentation", "Documents") },
  ].filter((item) => item.count > 0)
  return <>
    <Button variant="ghost" size="icon" aria-label="Workspace notifications" onClick={() => setOpen(true)}
      className="relative shrink-0 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
      <BellIcon className="size-4" />{alerts.length > 0 && <span aria-hidden className="absolute top-1.5 right-1.5 size-2 rounded-full bg-highlight" />}
    </Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle>Workspace notifications</DialogTitle><DialogDescription>Current items requiring attention.</DialogDescription></DialogHeader>
      {alerts.length ? <div className="divide-y rounded-lg border">{alerts.map((item) => <Link key={item.title} href={item.href}
        onClick={() => setOpen(false)} className="flex items-center gap-3 p-3 text-sm hover:bg-muted">
        <span className="flex-1 font-medium">{item.title}</span><span className="tabular-nums">{item.count}</span><ArrowRightIcon className="size-4 text-muted-foreground" />
      </Link>)}</div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No current items requiring attention.</p>}
    </DialogContent></Dialog>
  </>
}
