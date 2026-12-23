import type { Locator, Page } from '@playwright/test'
import { box, expect, open, pressKeyOn, test } from './support'

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })

/** Opens a menu and waits until its first item is at rest. */
async function openMenu(fab: Locator, firstItem: Locator) {
  await fab.click()
  await expect(fab).toHaveAttribute('aria-expanded', 'true')
  await expect(firstItem).toBeVisible()
  await expect
    .poll(async () => {
      const before = await box(firstItem)
      await firstItem.page().waitForTimeout(100)
      const after = await box(firstItem)
      return before.width > 56 && before.width === after.width
    })
    .toBe(true)
}

test.describe('FABMenu', () => {
  test('an item does its action and closes the menu', async ({ page }) => {
    await open(page, 'fab-menu')
    const fab = button(page, 'Message actions')
    const reply = button(page, 'Reply')
    await expect(fab).toHaveAttribute('aria-expanded', 'false')
    await expect(reply).toBeHidden()
    await openMenu(fab, reply)
    await reply.click()
    await expect(page.getByText('Last action: Reply')).toBeVisible()
    await expect(fab).toHaveAttribute('aria-expanded', 'false')
    await expect(reply).toBeHidden()
  })

  test('a controlled menu follows its state', async ({ page }) => {
    await open(page, 'fab-menu')
    const toggle = page.getByRole('switch', {
      name: 'Open the message actions',
    })
    await toggle.click()
    await expect(button(page, 'Reply')).toBeVisible()
    await button(page, 'Message actions').click()
    await expect(toggle).not.toBeChecked()
    await expect(button(page, 'Reply')).toBeHidden()
  })

  test('the items stack above the close button', async ({ page }) => {
    await open(page, 'fab-menu')
    const fab = button(page, 'Message actions')
    await openMenu(fab, button(page, 'Reply'))
    const forward = await box(button(page, 'Forward'))
    const archive = await box(button(page, 'Archive'))
    const close = await box(fab)
    expect(archive.height).toBeCloseTo(56, 0)
    expect(archive.y - (forward.y + forward.height)).toBeCloseTo(4, 0)
    expect(close.y - (archive.y + archive.height)).toBeCloseTo(8, 0)
    expect(archive.x + archive.width).toBeCloseTo(close.x + close.width, 0)
    expect(forward.x + forward.width).toBeCloseTo(close.x + close.width, 0)
  })

  test('a large FAB shrinks to the 56 px close button', async ({ page }) => {
    await open(page, 'fab-menu')
    const fab = button(page, 'Large size actions')
    // The click scrolls the page when the FAB is off the screen.
    await fab.scrollIntoViewIfNeeded()
    const before = await box(fab)
    expect(before.width).toBe(96)
    await fab.click()
    await expect.poll(async () => (await box(fab)).width).toBeCloseTo(56, 0)
    const after = await box(fab)
    expect(after.height).toBeCloseTo(56, 0)
    expect(after.y).toBeCloseTo(before.y, 0)
    expect(after.x + after.width).toBeCloseTo(before.x + before.width, 0)
  })

  test('the keyboard opens the menu, enters it, and Escape closes it', async ({
    page,
  }) => {
    await open(page, 'fab-menu')
    const fab = button(page, 'Message actions')
    await pressKeyOn(fab, 'Enter')
    const reply = button(page, 'Reply')
    await expect(reply).toBeVisible()
    await expect(fab).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(reply).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(reply).toBeHidden()
    await expect(fab).toBeFocused()
  })

  for (const { name, rtl, side } of [
    { name: 'Primary actions', rtl: false, side: 'right' },
    { name: 'Primary actions', rtl: true, side: 'left' },
    { name: 'Start actions', rtl: false, side: 'left' },
    { name: 'Start actions', rtl: true, side: 'right' },
  ] as const) {
    test(`"${name}" lines up at the ${side} in ${rtl ? 'RTL' : 'LTR'}`, async ({
      page,
    }) => {
      await open(page, 'fab-menu', { rtl })
      const fab = button(page, name)
      const photo = button(page, 'Photo')
      await openMenu(fab, photo)
      const item = await box(photo)
      const close = await box(fab)
      const edge = (rect: typeof item) =>
        side === 'left' ? rect.x : rect.x + rect.width
      expect(edge(item)).toBeCloseTo(edge(close), 0)
      expect(item.width).toBeGreaterThan(close.width)
    })
  }
})

test('an extended FAB collapses to its icon and expands again', async ({
  page,
}) => {
  await open(page, 'fab')
  const reply = button(page, 'Reply')
  const expanded = await box(reply)
  expect(expanded.width).toBeGreaterThan(80)
  await button(page, 'Collapse').click()
  await expect.poll(async () => (await box(reply)).width).toBeCloseTo(56, 0)
  await button(page, 'Expand').click()
  await expect
    .poll(async () => (await box(reply)).width)
    .toBeCloseTo(expanded.width, 0)
})
