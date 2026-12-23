import { expect, type Page, test } from '@playwright/test'
import { forecast, NOW } from '../src/test/forecast.ts'

const TABS = ['Per uur', '3 dagen', '14 dagen']

function getWidget(page: Page) {
  return page.locator('iframe[title="Weerwidget"]').contentFrame()
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  // No real requests to OpenWeatherMap, so no key is needed
  await page.route('**/api/forecast?*', (route) => route.fulfill({ json: forecast }))
  await page.goto('/')
})

test('sizes the iframe to its content, so it has no scrollbar of its own', async ({ page }) => {
  const widget = getWidget(page)

  for (const name of TABS) {
    await widget.getByRole('tab', { name }).click()
    await expect
      .poll(() => widget.locator('html').evaluate((html) => html.scrollHeight - html.clientHeight))
      .toBe(0)
  }
})

test('lets keyboard users switch tabs', async ({ page }) => {
  const widget = getWidget(page)
  await widget.getByRole('tab', { name: 'Per uur' }).focus()

  await page.keyboard.press('ArrowRight')

  await expect(widget.getByRole('tab', { name: '3 dagen' })).toBeFocused()
  await expect(widget.getByRole('tabpanel', { name: '3 dagen' })).toContainText('Morgen')
})

test('passes the chosen theme on to the widget', async ({ page }) => {
  const section = getWidget(page).getByRole('region', { name: 'Weer in Nieuwegein' })
  await expect(section).toHaveCSS('background-color', 'rgb(255, 255, 255)')

  await page.getByLabel('Thema widget').selectOption('Donker')

  await expect(section).toHaveCSS('background-color', 'rgb(31, 31, 31)')
})

test('fits on a screen of 320px without horizontal scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  const widget = getWidget(page)

  for (const name of TABS) {
    await widget.getByRole('tab', { name }).click()
    for (const root of [page.locator('html'), widget.locator('html')]) {
      expect(await root.evaluate((html) => html.scrollWidth - html.clientWidth)).toBe(0)
    }
  }
})
