import "server-only"

import { DatabaseSync } from "node:sqlite"
import { mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { isDeepStrictEqual } from "node:util"
import { createOperationsWorkspace, journalSchema, workspaceSchema, type Workspace } from "@/lib/operations-workspace"

/**
 * SOT_KEYWORDS: operations-repository, workspace-persistence
 * Owns local SQLite persistence for the operations workspace. A revision prevents
 * concurrent sessions from silently overwriting each other. Server actions call
 * this repository after validating their input.
 */
const kinds = ["jobs", "invoices", "expenses", "advances", "bills", "accounts", "journals", "registers", "company", "savedReports", "reconciliations", "parties", "documentRecords"] as const
type Kind = (typeof kinds)[number]
let database: DatabaseSync | undefined

function writeRecords(db: DatabaseSync, workspace: Workspace) {
  db.exec("DELETE FROM workspace_records")
  const insert = db.prepare("INSERT INTO workspace_records (kind, id, position, payload) VALUES (?, ?, ?, ?)")
  for (const kind of kinds) {
    workspace[kind].forEach((record, position) => insert.run(kind, record.id, position, JSON.stringify(record)))
  }
}

function getDatabase() {
  if (database) return database
  const path = process.env.TENVO_DATA_PATH || join(process.cwd(), ".data", "tenvo.sqlite")
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec("CREATE TABLE IF NOT EXISTS workspace_meta (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL)")
  db.exec("CREATE TABLE IF NOT EXISTS workspace_records (kind TEXT NOT NULL, id TEXT NOT NULL, position INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY (kind, id))")
  db.exec("CREATE TABLE IF NOT EXISTS workspace_activity (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, reference TEXT NOT NULL, action TEXT NOT NULL, occurred TEXT NOT NULL)")
  db.exec("BEGIN IMMEDIATE")
  try {
    const inserted = db.prepare("INSERT OR IGNORE INTO workspace_meta (id, revision) VALUES (1, 0)").run()
    if (inserted.changes === 1) writeRecords(db, createOperationsWorkspace())
    db.exec("COMMIT")
  } catch (error) {
    db.exec("ROLLBACK")
    db.close()
    throw error
  }
  database = db
  return db
}

function isKind(value: unknown): value is Kind {
  return kinds.some((kind) => kind === value)
}

export function readOperationsWorkspace() {
  // Hosted functions have no durable local filesystem. The hosted workspace
  // starts from the bundled records and saves changes in the viewer's browser.
  if (process.env.VERCEL) return { workspace: createOperationsWorkspace(), revision: 0 }
  const db = getDatabase()
  db.exec("BEGIN")
  try {
    const meta = db.prepare("SELECT revision FROM workspace_meta WHERE id = 1").get()
    if (typeof meta?.revision !== "number") throw new Error("Workspace revision is unavailable")
    const records: Record<Kind, unknown[]> = {
      jobs: [], invoices: [], expenses: [], advances: [], bills: [], accounts: [], journals: [], registers: [], company: [], savedReports: [], reconciliations: [], parties: [], documentRecords: [],
    }
    for (const row of db.prepare("SELECT kind, payload FROM workspace_records ORDER BY kind, position").all()) {
      if (!isKind(row.kind) || typeof row.payload !== "string") throw new Error("Workspace record is invalid")
      const record: unknown = JSON.parse(row.payload)
      records[row.kind].push(record)
    }
    const workspace = workspaceSchema.parse(records)
    db.exec("COMMIT")
    return { workspace, revision: meta.revision }
  } catch (error) {
    db.exec("ROLLBACK")
    throw error
  }
}

export function writeOperationsWorkspace(workspace: Workspace, revision: number) {
  if (process.env.VERCEL) return { ok: false, message: "Hosted changes are stored in the browser." } as const
  const db = getDatabase()
  db.exec("BEGIN IMMEDIATE")
  try {
    const meta = db.prepare("SELECT revision FROM workspace_meta WHERE id = 1").get()
    if (meta?.revision !== revision) {
      db.exec("ROLLBACK")
      return { ok: false, message: "This workspace changed in another session. Reload the latest records before continuing." } as const
    }
    for (const row of db.prepare("SELECT payload FROM workspace_records WHERE kind = 'journals'").all()) {
      if (typeof row.payload !== "string") throw new Error("Journal record is invalid")
      const payload: unknown = JSON.parse(row.payload)
      const previous = journalSchema.parse(payload)
      if (previous.status !== "Posted") continue
      const current = workspace.journals.find((entry) => entry.id === previous.id)
      if (!current || JSON.stringify(current) !== JSON.stringify(previous)) {
        db.exec("ROLLBACK")
        return { ok: false, message: "Posted entries cannot be edited or removed. Record a reversal instead." } as const
      }
    }
    const previous = new Map<string, unknown>()
    for (const row of db.prepare("SELECT kind, id, payload FROM workspace_records").all()) {
      if (typeof row.kind === "string" && typeof row.id === "string" && typeof row.payload === "string") {
        const payload: unknown = JSON.parse(row.payload)
        previous.set(row.kind + ":" + row.id, payload)
      }
    }
    const log = db.prepare("INSERT INTO workspace_activity (kind, reference, action, occurred) VALUES (?, ?, ?, ?)")
    const occurred = new Date().toISOString()
    for (const kind of kinds) {
      for (const record of workspace[kind]) {
        const key = kind + ":" + record.id
        if (!previous.has(key)) log.run(kind, record.id, "Created", occurred)
        else if (!isDeepStrictEqual(previous.get(key), record)) log.run(kind, record.id, "Updated", occurred)
        previous.delete(key)
      }
    }
    for (const key of previous.keys()) {
      const separator = key.indexOf(":")
      log.run(key.slice(0, separator), key.slice(separator + 1), "Removed", occurred)
    }
    writeRecords(db, workspace)
    db.prepare("UPDATE workspace_meta SET revision = revision + 1 WHERE id = 1").run()
    db.exec("COMMIT")
    return { ok: true, revision: revision + 1 } as const
  } catch (error) {
    db.exec("ROLLBACK")
    throw error
  }
}

export function readWorkspaceActivity() {
  if (process.env.VERCEL) return []
  return getDatabase().prepare("SELECT id, kind, reference, action, occurred FROM workspace_activity ORDER BY id DESC LIMIT 500").all().flatMap((row) =>
    typeof row.id === "number" && typeof row.kind === "string" && typeof row.reference === "string" &&
    typeof row.action === "string" && typeof row.occurred === "string"
      ? [{ id: String(row.id), kind: row.kind, reference: row.reference, action: row.action, occurred: row.occurred }] : [])
}

