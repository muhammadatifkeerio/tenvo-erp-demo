import { z } from "zod"

export const registerDefinitions = [
  { key: "shipping-lines", moduleId: "operations", page: "Shipping Lines", nameLabel: "Shipping line", referenceLabel: "Carrier code", dateLabel: "Effective date", statuses: ["Active", "Inactive"], description: "Maintain carrier references used in shipment operations." },
  { key: "sales-tax", moduleId: "tax", page: "Sales Tax (SRB/PRA)", nameLabel: "Return name", referenceLabel: "Registration reference", dateLabel: "Period end", statuses: ["Draft", "Prepared", "Filed"], description: "Track sales tax return preparation and filing records." },
  { key: "income-tax", moduleId: "tax", page: "Income Tax / WHT", nameLabel: "Record name", referenceLabel: "Tax reference", dateLabel: "Period end", statuses: ["Draft", "Prepared", "Filed"], description: "Maintain income tax and withholding records by period." },
  { key: "fbr-returns", moduleId: "tax", page: "FBR Returns", nameLabel: "Return name", referenceLabel: "Return reference", dateLabel: "Period end", statuses: ["Draft", "Prepared", "Filed"], description: "Track return preparation and externally filed references." },
  { key: "tax-reports", moduleId: "tax", page: "Tax Reports", nameLabel: "Report name", referenceLabel: "Report reference", dateLabel: "Period end", statuses: ["Draft", "Prepared", "Reviewed"], description: "Organize tax reports and their review status." },
  { key: "compliance-alerts", moduleId: "tax", page: "Compliance Alerts", nameLabel: "Alert", referenceLabel: "Reference", dateLabel: "Due date", statuses: ["Open", "In progress", "Resolved"], description: "Track compliance follow-ups and their due dates." },
  { key: "filing-support", moduleId: "tax", page: "e-Filing Support", nameLabel: "Request", referenceLabel: "Case reference", dateLabel: "Opened date", statuses: ["Open", "In progress", "Closed"], description: "Manage filing support requests and follow-up notes." },
  { key: "report-tax", moduleId: "reports", page: "Tax Reports", nameLabel: "Report name", referenceLabel: "Report reference", dateLabel: "Period end", statuses: ["Draft", "Prepared", "Reviewed"], description: "Review the tax reports maintained in the workspace." },
  { key: "templates", moduleId: "settings", page: "Templates", nameLabel: "Template name", referenceLabel: "Template reference", dateLabel: "Effective date", statuses: ["Active", "Inactive"], description: "Maintain reusable document wording and reference notes." },
] as const

export const registerRecordSchema = z.object({
  id: z.string().min(1), section: z.string().min(1), name: z.string().min(1), reference: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), status: z.string(), notes: z.string(),
}).superRefine((record, context) => {
  const definition = registerDefinitions.find((item) => item.key === record.section)
  if (!definition || !definition.statuses.some((status) => status === record.status)) {
    context.addIssue({ code: "custom", message: "Select a valid record status." })
  }
})
export type RegisterRecord = z.infer<typeof registerRecordSchema>

