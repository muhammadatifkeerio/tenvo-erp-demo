"use client"

import { isValidElement, useMemo, useState, type ReactNode } from "react"
import { MagnifyingGlassIcon, ArrowRightIcon, ArrowsDownUpIcon, DownloadSimpleIcon, CaretLeftIcon, CaretRightIcon, TrayIcon } from "@phosphor-icons/react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"

export function PageHeading({ title, description, action }: { title: string, description: string, action?: ReactNode }) {
  return <div className="flex flex-wrap items-start justify-between gap-4">
    <div className="space-y-1">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
    </div>
    {action}
  </div>
}

export function StatStrip({ items }: { items: { label: string, value: string, detail?: string }[] }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
    {items.map((item) => <Card key={item.label} className="gap-1 py-4">
      <CardContent className="space-y-1 px-4">
        <p className="text-sm text-muted-foreground">{item.label}</p>
        <p className="text-xl font-semibold tracking-tight tabular-nums">{item.value}</p>
        {item.detail && <p className="text-xs text-muted-foreground">{item.detail}</p>}
      </CardContent>
    </Card>)}
  </div>
}

export function StatusBadge({ status }: { status: string }) {
  const tone = ["Paid", "Delivered", "Approved", "Posted", "Reconciled", "Filed", "Active", "Resolved", "Reviewed"].includes(status)
    ? "bg-positive/15 text-positive"
    : ["Documents Pending", "Pending", "Draft"].includes(status)
      ? "bg-chart-3/15 text-chart-3"
      : "bg-primary/15 text-primary"
  return <Badge variant="secondary" className={tone}>{status}</Badge>
}

type Column<T> = { label: string, value: (row: T) => ReactNode }
function textValue(value: ReactNode): string {
  if (typeof value === "string" || typeof value === "number") return String(value)
  if (Array.isArray(value)) return value.map(textValue).join("")
  if (isValidElement<{ children?: ReactNode }>(value)) return textValue(value.props.children)
  return ""
}

export function Register<T extends { id: string }>({ title, rows, columns, searchText, statusOf, onSelect }: {
  title: string, rows: T[], columns: Column<T>[], searchText: (row: T) => string,
  statusOf?: (row: T) => string, onSelect: (row: T) => void,
}) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("All statuses")
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState<{ label: string, ascending: boolean } | null>(null)
  const statuses = statusOf ? Array.from(new Set(rows.map(statusOf))).sort() : []
  const filtered = useMemo(() => rows.filter((row) =>
    searchText(row).toLowerCase().includes(query.trim().toLowerCase()) &&
    (!statusOf || status === "All statuses" || statusOf(row) === status)
  ).sort((a, b) => {
    const column = columns.find((item) => item.label === sort?.label)
    if (!column || !sort) return 0
    return textValue(column.value(a)).localeCompare(textValue(column.value(b)), undefined, { numeric: true }) * (sort.ascending ? 1 : -1)
  }), [rows, query, status, searchText, statusOf, columns, sort])
  function columnText(column: Column<T>, row: T) {
    return textValue(column.value(row)) || statusOf?.(row) || ""
  }
  function exportRecords() {
    const quote = (value: string) => '"' + value.replaceAll('"', '""') + '"'
    const csv = [columns.map((column) => quote(column.label)).join(","),
      ...filtered.map((row) => columns.map((column) => quote(columnText(column, row))).join(","))].join("\r\n")
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".csv"
    link.click()
    URL.revokeObjectURL(url)
  }
  const pageSize = 8
  const current = Math.min(page, Math.max(0, Math.ceil(filtered.length / pageSize) - 1))
  return <Card className="gap-0 py-0">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
      <h2 className="font-semibold">{title}</h2>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label={"Search " + title} placeholder="Search records" value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(0) }} className="h-9 w-48 pl-9" />
        </div>
        {statusOf && <select aria-label="Filter by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(0) }}
          className="h-9 rounded-lg border bg-card px-3 text-sm">
          {["All statuses", ...statuses].map((item) => <option key={item}>{item}</option>)}
        </select>}
        <Button variant="outline" size="sm" onClick={exportRecords} disabled={filtered.length === 0}><DownloadSimpleIcon /> Export</Button>
      </div>
    </div>
    <p className="px-4 pt-2 text-xs text-muted-foreground md:hidden">Scroll horizontally for more columns.</p>
    <Table>
      <TableHeader className="bg-muted/40"><TableRow>
        {columns.map((column) => <TableHead key={column.label} className="px-4"
          aria-sort={sort?.label === column.label ? (sort.ascending ? "ascending" : "descending") : "none"}>
          <button className="inline-flex items-center gap-1.5 hover:text-primary" onClick={() => {
            setSort({ label: column.label, ascending: sort?.label === column.label ? !sort.ascending : true }); setPage(0)
          }}>{column.label}<ArrowsDownUpIcon className={"size-3.5 " + (sort?.label === column.label ? "text-primary" : "text-muted-foreground")} /></button>
        </TableHead>)}
        <TableHead><span className="sr-only">Details</span></TableHead>
      </TableRow></TableHeader>
      <TableBody>
        {filtered.slice(current * pageSize, (current + 1) * pageSize).map((row) => <TableRow key={row.id}>
          {columns.map((column) => <TableCell key={column.label} className="px-4 py-3">{column.value(row)}</TableCell>)}
          <TableCell className="pr-4 text-right"><Button variant="ghost" size="sm" onClick={() => onSelect(row)} aria-label={"View " + row.id}>View <ArrowRightIcon /></Button></TableCell>
        </TableRow>)}
      </TableBody>
    </Table>
    {filtered.length === 0 && <div className="flex flex-col items-center gap-2 p-8 text-center text-muted-foreground">
      <TrayIcon className="size-6" /><p>No matching records</p>
      <Button variant="outline" size="sm" onClick={() => { setQuery(""); setStatus("All statuses"); setPage(0) }}>Clear filters</Button>
    </div>}
    <div className="flex items-center justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground">
      <span>{filtered.length} records</span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={current === 0} onClick={() => setPage(current - 1)}><CaretLeftIcon /></Button>
        <span>Page {current + 1} of {Math.max(1, Math.ceil(filtered.length / pageSize))}</span>
        <Button variant="outline" size="icon-sm" aria-label="Next page" disabled={(current + 1) * pageSize >= filtered.length} onClick={() => setPage(current + 1)}><CaretRightIcon /></Button>
      </div>
    </div>
  </Card>
}

export function DetailSheet({ open, onClose, title, description, children }: {
  open: boolean, onClose: () => void, title: string, description: string, children: ReactNode,
}) {
  return <Sheet open={open} onOpenChange={(value) => { if (!value) onClose() }}>
    <SheetContent className="w-full sm:max-w-lg">
      <SheetHeader className="border-b pr-14"><SheetTitle>{title}</SheetTitle><SheetDescription>{description}</SheetDescription></SheetHeader>
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-6">{children}</div>
    </SheetContent>
  </Sheet>
}

export function DetailList({ items }: { items: { label: string, value: ReactNode }[] }) {
  return <dl className="divide-y rounded-lg border">
    {items.map((item) => <div key={item.label} className="flex justify-between gap-4 px-3 py-2.5 text-sm">
      <dt className="text-muted-foreground">{item.label}</dt><dd className="text-right font-medium">{item.value || "—"}</dd>
    </div>)}
  </dl>
}

export function FormDialog({ open, onClose, title, description, children }: {
  open: boolean, onClose: () => void, title: string, description: string, children: ReactNode,
}) {
  return <Dialog open={open} onOpenChange={(value) => { if (!value) onClose() }}>
    <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
      <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
      {children}
    </DialogContent>
  </Dialog>
}

export function FormField({ label, htmlFor, children }: { label: string, htmlFor: string, children: ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-2"><Label htmlFor={htmlFor}>{label}</Label>{children}</div>
}

export const selectClass = "h-9 w-full rounded-lg border bg-card px-3 text-sm focus-visible:outline-ring"

