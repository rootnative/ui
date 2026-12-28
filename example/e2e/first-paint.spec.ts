import type { Page } from '@playwright/test'
import { box, expect, runtime, test } from './support'

/** Opens a page and holds its scripts until the returned function runs. */
async function openBeforeScripts(page: Page, path: string) {
  let release = () => {}
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(/\/_expo\/static\/js\//, async (route) => {
    await released
    await route.continue()
  })
  await page.goto(path, { waitUntil: 'commit' })
  return release
}

const colorOf = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element) => getComputedStyle(element).color)

const themeReady = (page: Page) =>
  expect(page.locator('html')).toHaveAttribute('data-rootnative-theme-ready')

test.describe('The first paint in the dark theme', () => {
  test.use({ colorScheme: 'dark' })

  for (const route of [
    './',
    'button',
    'i18n',
    'showcase',
    'showcase/media-card',
  ]) {
    test(`${route} shows its title and intro before the script runs`, async ({
      page,
    }) => {
      const release = await openBeforeScripts(page, route)
      const title = page.getByRole('heading', { level: 2 })
      const intro = page.locator('[data-paint="intro"]')
      await expect(title).toBeVisible()
      await expect(intro).toBeVisible()
      // The rest still holds the light theme, so it stays hidden.
      await expect(page.locator('[role="banner"]')).toBeHidden()

      const before = {
        title: await colorOf(page, '[data-paint="title"]'),
        intro: await colorOf(page, '[data-paint="intro"]'),
        titleBox: await box(title),
        introBox: await box(intro),
      }
      release()
      await themeReady(page)
      await expect(page.locator('[role="banner"]')).toBeVisible()
      await expect(title).toHaveCSS('color', before.title)
      await expect(intro).toHaveCSS('color', before.intro)
      // On react-native-web the HTML of the home screen has the phone layout.
      if (route !== './' || (await runtime(page)) === 'rootnative') {
        expect(await box(title)).toEqual(before.titleBox)
        expect(await box(intro)).toEqual(before.introBox)
      }
    })
  }

  test('the embed never shows the title that it drops', async ({ page }) => {
    const release = await openBeforeScripts(page, './?embed=1')
    const title = page.locator('main [role="heading"], main h2')
    await expect(title.first()).toBeAttached()
    await expect(page.getByText('Root Native UI', { exact: true })).toBeHidden()
    release()
    await themeReady(page)
    await expect(page.getByPlaceholder(/^Search \d+ components$/)).toBeVisible()
    await expect(page.getByText('Root Native UI', { exact: true })).toBeHidden()
  })
})
