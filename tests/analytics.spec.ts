import { test, expect } from "@playwright/test"
import { createOperationsWorkspace, recordAdvance, workspaceSchema } from "../lib/operations-workspace"
import { jobFinancials, postedBalances, sumMoney, workspaceOverview } from "../lib/operations-analytics"

test("financial summaries use linked records and posted journals", () => {
  const workspace = createOperationsWorkspace()
  expect(workspaceSchema.safeParse(workspace).success).toBeTruthy()
  expect(sumMoney([0.1, 0.2, -0.3])).toBe(0)
  const job = workspace.jobs[0]
  const financials = jobFinancials(workspace, job)
  expect(financials.gross).toBe(sumMoney([job.fee, -financials.direct]))
  expect(financials.totalCost).toBe(sumMoney([financials.direct, financials.reimbursable]))
  const balances = postedBalances(workspace)
  expect(sumMoney(balances.map((item) => item.balance))).toBe(0)
  const next = recordAdvance(workspace, job.id, 125.25, "2026-12-05")
  expect(next.journals[0].date).toBe("2026-12-05")
  expect(sumMoney(postedBalances(next).map((item) => item.balance))).toBe(0)
  expect(workspaceOverview(next, "2026-12-05", "2026-12-05").cash).toBe(125.25)
  expect(workspace.journals).toHaveLength(next.journals.length - 1)
})
