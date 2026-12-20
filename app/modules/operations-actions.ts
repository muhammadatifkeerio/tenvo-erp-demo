"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { workspaceSchema } from "@/lib/operations-workspace"
import { readOperationsWorkspace, readWorkspaceActivity, writeOperationsWorkspace } from "@/lib/operations-repository"

const saveSchema = z.object({ workspace: workspaceSchema, revision: z.number().int().nonnegative() })

export async function reloadOperationsWorkspace() {
  return readOperationsWorkspace()
}

export async function loadWorkspaceActivity() {
  return readWorkspaceActivity()
}

export async function saveOperationsWorkspace(input: unknown) {
  const result = saveSchema.safeParse(input)
  if (!result.success) return { ok: false, message: "The workspace contains an incomplete or inconsistent record." } as const
  try {
    const saved = writeOperationsWorkspace(result.data.workspace, result.data.revision)
    if (saved.ok) revalidatePath("/dashboard")
    return saved
  } catch {
    return { ok: false, message: "Changes could not be saved. Check the workspace storage and try again." } as const
  }
}

