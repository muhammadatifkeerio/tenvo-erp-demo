import { test, expect } from "@playwright/test"
import { modules, modulePath } from "../lib/erp-navigation"

test("business module routes respond", async ({ request }) => {
  test.setTimeout(180000)
  for (const selectedModule of modules) {
    const pages = selectedModule.pages.filter((page) => page !== "Users & Roles")
    for (const page of [undefined, ...pages]) {
      const path = modulePath(selectedModule.id, page)
      const response = await request.get(path)
      expect(response.status(), path).toBe(200)
    }
  }
})
