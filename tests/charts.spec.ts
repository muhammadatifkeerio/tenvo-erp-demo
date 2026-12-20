import { expect, test } from "@playwright/test"

async function choose(page: import("@playwright/test").Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label }).click()
  await page.getByRole("option", { name: option, exact: true }).click()
}

test.describe("responsive dashboard charts", () => {
  test("overview trend switches data and chart type without shrinking", async ({ page }) => {
    await page.setViewportSize({ width: 1365, height: 900 })
    await page.goto("/dashboard")
    const trend = page.getByRole("img", { name: /Monthly jobs and monthly service revenue/ })
    await expect(trend).toBeVisible()
    await choose(page, "Monthly trend data", "Revenue only")
    await expect(page.getByRole("img", { name: /monthly service revenue from July/ })).toBeVisible()
    for (const kind of ["Area", "Bar", "Line"]) {
      await choose(page, "Monthly job and revenue chart type", kind)
      await expect(page.getByRole("img", { name: /monthly service revenue from July/ })).toBeVisible()
    }
    await page.setViewportSize({ width: 390, height: 844 })
    const mobileTrend = page.getByRole("img", { name: /monthly service revenue from July/ })
    await expect(mobileTrend).toBeVisible()
    await expect.poll(async () => (await mobileTrend.boundingBox())?.width ?? 0).toBeGreaterThan(300)
    await expect.poll(async () => (await mobileTrend.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(300)
  })

  test("status chart type changes keep a full responsive plot on desktop and mobile", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto("/dashboard")
    await choose(page, "Job Status chart type", "Line")
    const line = page.getByRole("img", { name: /^Job Status:/ })
    await expect(line).toBeVisible()
    await expect.poll(async () => (await line.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(250)
    await choose(page, "Job Status chart type", "Area")
    await expect(page.getByRole("img", { name: /^Job Status:/ })).toBeVisible()
    await choose(page, "Job Status chart type", "Donut")
    await expect(page.getByRole("img", { name: /^Job Status:/ })).toBeVisible()

    await page.setViewportSize({ width: 390, height: 844 })
    await choose(page, "Job Status chart type", "Bar")
    const mobilePlot = page.getByRole("img", { name: /^Job Status:/ })
    await expect(mobilePlot).toBeVisible()
    await expect.poll(async () => (await mobilePlot.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(250)
  })
})
