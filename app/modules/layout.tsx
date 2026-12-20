import { AppShell } from "@/components/app-shell"
import { OperationsWorkspaceProvider } from "@/components/operations-workspace-provider"
import { Suspense } from "react"
import { connection } from "next/server"
import { readOperationsWorkspace } from "@/lib/operations-repository"

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>
    <Suspense fallback={<div role="status" className="p-6 text-sm text-muted-foreground">Loading workspace…</div>}>
      <WorkspaceContent>{children}</WorkspaceContent>
    </Suspense>
  </AppShell>
}

async function WorkspaceContent({ children }: { children: React.ReactNode }) {
  await connection()
  const initial = readOperationsWorkspace()
  return <OperationsWorkspaceProvider initial={initial} browserStorage={Boolean(process.env.VERCEL)}>{children}</OperationsWorkspaceProvider>
}
