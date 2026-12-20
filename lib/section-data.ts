import { z } from "zod"

// Canonical contract for the section records used by the dashboard.
export const sectionSchema = z.object({
  id: z.number(),
  header: z.string(),
  type: z.string(),
  status: z.string(),
  target: z.string(),
  limit: z.string(),
  reviewer: z.string(),
})

export type Section = z.infer<typeof sectionSchema>

export function statusColor(status: string) {
  if (status === "Done") return "var(--chart-2)"
  if (status === "In Process") return "var(--chart-3)"
  return "var(--chart-1)"
}
