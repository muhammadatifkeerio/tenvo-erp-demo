"use client"

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from "react"
import { Button } from "@/components/ui/button"
import { reloadOperationsWorkspace, saveOperationsWorkspace } from "@/app/modules/operations-actions"
import { workspaceSchema, type Workspace, type WorkspaceSnapshot } from "@/lib/operations-workspace"

type Activity = { id: string, kind: string, reference: string, action: string, occurred: string }
const browserKey = "tenvo-workspace-v1"
const recordKinds = ["jobs", "invoices", "expenses", "advances", "bills", "accounts", "journals", "registers", "company", "savedReports", "reconciliations", "parties", "documentRecords"] as const

/**
 * SOT_KEYWORDS: operations-workspace-state
 * Coordinates optimistic edits with serialized persistent saves. Views consume
 * useOperationsWorkspace. The repository owns stored records and revisions.
 */
const OperationsContext = createContext<{
  workspace: Workspace
  update: Dispatch<SetStateAction<Workspace>>
  localActivity: Activity[] | null
} | null>(null)

const subscribeToHydration = () => () => {}
const clientReady = () => true
const serverReady = () => false

export function OperationsWorkspaceProvider({ children, initial, browserStorage = false }: { children: React.ReactNode, initial: WorkspaceSnapshot, browserStorage?: boolean }) {
  const hydrated = useSyncExternalStore(subscribeToHydration, clientReady, serverReady)
  const [workspace, setWorkspace] = useState(initial.workspace)
  const current = useRef(initial.workspace)
  const revision = useRef(initial.revision)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const blocked = useRef(false)
  const [pending, setPending] = useState(0)
  const [error, setError] = useState("")
  const [ready, setReady] = useState(!browserStorage)
  const [localActivity, setLocalActivity] = useState<Activity[] | null>(browserStorage ? [] : null)
  const activityRef = useRef<Activity[]>([])

  useEffect(() => {
    if (!browserStorage) return
    let active = true
    queueMicrotask(() => {
      if (!active) return
      try {
        const stored = localStorage.getItem(browserKey)
        if (stored) {
          const parsed: unknown = JSON.parse(stored)
          if (typeof parsed !== "object" || !parsed || !("workspace" in parsed)) throw new Error("Invalid workspace")
          const workspace = workspaceSchema.parse(parsed.workspace)
          current.current = workspace
          setWorkspace(workspace)
          if ("activity" in parsed && Array.isArray(parsed.activity)) {
            const activity = parsed.activity.filter((item): item is Activity => item && typeof item.id === "string" && typeof item.kind === "string" &&
              typeof item.reference === "string" && typeof item.action === "string" && typeof item.occurred === "string")
            activityRef.current = activity
            setLocalActivity(activity)
          }
        }
      } catch {
        setError("Browser workspace could not be loaded. The original records are shown.")
      }
      setReady(true)
    })
    return () => { active = false }
  }, [browserStorage])

  const update = useCallback((action: SetStateAction<Workspace>) => {
    const next = typeof action === "function" ? action(current.current) : action
    if (browserStorage) {
      try {
        const occurred = new Date().toISOString()
        const changes: Activity[] = []
        for (const kind of recordKinds) {
          const previous = new Map(current.current[kind].map((item) => [item.id, JSON.stringify(item)]))
          for (const item of next[kind]) {
            const before = previous.get(item.id)
            if (before !== JSON.stringify(item)) changes.push({ id: occurred + ":" + kind + ":" + item.id, kind, reference: item.id, action: before ? "Updated" : "Created", occurred })
            previous.delete(item.id)
          }
          for (const id of previous.keys()) changes.push({ id: occurred + ":" + kind + ":" + id, kind, reference: id, action: "Removed", occurred })
        }
        const activity = [...changes, ...activityRef.current].slice(0, 500)
        localStorage.setItem(browserKey, JSON.stringify({ workspace: next, activity }))
        activityRef.current = activity
        setLocalActivity(activity)
        current.current = next
        setWorkspace(next)
        setError("")
      } catch {
        setError("Changes could not be saved in this browser.")
      }
      return
    }
    current.current = next
    setWorkspace(next)
    if (blocked.current) return
    setPending((count) => count + 1)
    queue.current = queue.current.then(async () => {
      if (blocked.current) return
      try {
        const result = await saveOperationsWorkspace({ workspace: next, revision: revision.current })
        if (!result.ok) { blocked.current = true; setError(result.message); return }
        revision.current = result.revision
      } catch {
        blocked.current = true
        setError("Changes could not be saved. Retry or reload the saved records.")
      }
    }).finally(() => setPending((count) => count - 1))
  }, [browserStorage])

  async function reload() {
    try {
      const latest = await reloadOperationsWorkspace()
      current.current = latest.workspace
      revision.current = latest.revision
      blocked.current = false
      setWorkspace(latest.workspace)
      setError("")
    } catch {
      setError("Saved records could not be loaded. Please try again.")
    }
  }

  function retry() {
    blocked.current = false
    setError("")
    update(current.current)
  }

  return <OperationsContext.Provider value={{ workspace, update, localActivity }}>
    {browserStorage && <div className="border-b bg-muted/40 px-4 py-2 text-xs text-muted-foreground md:px-6">Workspace changes are saved in this browser.</div>}
    <div className="contents" inert={!hydrated || !ready}>{children}</div>
    {(pending > 0 || error) && <div role="status" className="fixed right-4 bottom-4 z-50 max-w-sm rounded-xl border bg-popover p-4 text-sm text-popover-foreground shadow-lg">
      {error ? <div className="flex flex-col gap-3">
        <p>{error}</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={retry}>Retry save</Button>
          <Button size="sm" variant="outline" onClick={reload}>Reload saved records</Button>
        </div>
      </div> : "Saving changes…"}
    </div>}
  </OperationsContext.Provider>
}

export function useOperationsWorkspace() {
  const context = useContext(OperationsContext)
  if (!context) throw new Error("OperationsWorkspaceProvider is required")
  return context
}

