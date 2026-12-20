"use client"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import Link from "next/link"
import { modulePath } from "@/lib/erp-navigation"
import { buttonVariants } from "@/components/ui/button"

export type ConsignmentRow = { job: string, client: string, gd: string, port: string, status: string, fee: string }

export function DataTable({ data, query, onQueryChange }: {
  data: readonly ConsignmentRow[]
  query: string
  onQueryChange: (value: string) => void
}) {
  const term = query.trim().toLowerCase()
  const rows = data.filter((row) => Object.values(row).some((value) => value.toLowerCase().includes(term)))
  return (
    <Card id="consignments" className="min-w-0">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
        <CardTitle>Recent Consignments</CardTitle>
        <CardDescription>Latest jobs in the register</CardDescription>
        </div>
        <Link className={buttonVariants({ variant: "ghost", size: "sm" })} href={modulePath("operations", "Job Tracking")}>View all</Link>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-col gap-3">
        <div className="min-w-0 overflow-hidden rounded-lg border">
        <Table className="min-w-[44rem]">
          <TableHeader className="bg-muted/50"><TableRow>
            {["Job No.", "Client", "GD No.", "Port / Terminal", "Status", "Service Fee"].map((label) => <TableHead key={label}>{label}</TableHead>)}
          </TableRow></TableHeader>
          <TableBody>{rows.map((row) => (
            <TableRow key={row.job}>
              <TableCell className="font-medium whitespace-nowrap">{row.job}</TableCell>
              <TableCell>{row.client}</TableCell><TableCell>{row.gd}</TableCell><TableCell>{row.port}</TableCell>
              <TableCell><Badge variant="outline" className="whitespace-nowrap">{row.status}</Badge></TableCell>
              <TableCell className="text-right whitespace-nowrap tabular-nums">{row.fee}</TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
        </div>
        {rows.length === 0 && <p className="text-sm text-muted-foreground">No consignments match your search.</p>}
        {query && <button className="self-start text-sm underline" onClick={() => onQueryChange("")}>Clear search</button>}
      </CardContent>
    </Card>
  )
}
