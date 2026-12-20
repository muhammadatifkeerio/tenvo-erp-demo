import type { Section } from "@/lib/section-data"
import type visitorData from "./visitor-data.json"

export type VisitorPoint = (typeof visitorData)[number]

export function getOverview(sections: Section[]) {
  const statuses = new Map<string, number>()

  for (const section of sections) {
    statuses.set(section.status, (statuses.get(section.status) ?? 0) + 1)
  }

  return {
    total: sections.length,
    done: statuses.get("Done") ?? 0,
    inProcess: statuses.get("In Process") ?? 0,
    unassigned: sections.filter((section) => section.reviewer === "Assign reviewer").length,
    statuses: Array.from(statuses, ([name, count]) => ({ name, count })),
  }
}

export type Overview = ReturnType<typeof getOverview>
