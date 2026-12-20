import { Suspense } from "react"
import { connection } from "next/server"
import { DashboardWorkspace } from "./workspace"
import { operations } from "./operations-data"
import { readOperationsWorkspace } from "@/lib/operations-repository"
import { OperationsWorkspaceProvider } from "@/components/operations-workspace-provider"

export default function Dashboard() {
  return <Suspense fallback={<div role="status" className="p-6 text-sm text-muted-foreground">Loading overview…</div>}>
    <DashboardContent />
  </Suspense>
}

async function DashboardContent() {
  await connection()
  const initial = readOperationsWorkspace()
  return <OperationsWorkspaceProvider initial={initial} browserStorage={Boolean(process.env.VERCEL)}>
    <DashboardWorkspace data={operations} />
  </OperationsWorkspaceProvider>
}

