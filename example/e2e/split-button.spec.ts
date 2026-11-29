import { box, expect, open, test } from './support'

test.describe('SplitButton', () => {
  test('the trailing button opens the menu and an item closes it', async ({
    page,
  }) => {
    await open(page, 'split-button')
    const trailing = page.getByRole('button', {
      name: 'More save options, filled',
    })
    await expect(trailing).toHaveAttribute('aria-haspopup', 'menu')
    await expect(trailing).toHaveAttribute('aria-expanded', 'false')
    await trailing.click()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    await expect(trailing).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('menuitem', { name: 'Save as' }).click()
    await expect(menu).toBeHidden()
    await expect(page.getByText('Last action: Save as (filled)')).toBeVisible()
    await expect(trailing).toHaveAttribute('aria-expanded', 'false')
  })

  test('the leading button does its action and opens no menu', async ({
    page,
  }) => {
    await open(page, 'split-button')
    await page.getByRole('button', { name: 'Save' }).first().click()
    await expect(page.getByText('Last action: Save (filled)')).toBeVisible()
    await expect(page.getByRole('menu')).toBeHidden()
  })

  test('the menu opens below the trailing button', async ({ page }) => {
    await open(page, 'split-button')
    const trailing = page.getByRole('button', {
      name: 'More save options, filled',
    })
    await trailing.click()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    const trailingBox = await box(trailing)
    const menuBox = await box(menu)
    expect(
      Math.abs(menuBox.y - (trailingBox.y + trailingBox.height)),
    ).toBeLessThan(16)
    const trailingEnd = trailingBox.x + trailingBox.width
    const menuEnd = menuBox.x + menuBox.width
    expect(Math.abs(menuEnd - trailingEnd)).toBeLessThan(2)
  })

  test('the two buttons are 2 px apart and equally tall', async ({ page }) => {
    await open(page, 'split-button')
    const leadingBox = await box(
      page.getByRole('button', { name: 'Save' }).first(),
    )
    const trailingBox = await box(
      page.getByRole('button', { name: 'More save options, filled' }),
    )
    expect(trailingBox.x - (leadingBox.x + leadingBox.width)).toBeCloseTo(2, 0)
    expect(leadingBox.height).toBe(40)
    expect(trailingBox.height).toBe(40)
    expect(trailingBox.width).toBe(48)
  })

  test('Escape closes the menu and gives the focus back', async ({ page }) => {
    await open(page, 'split-button')
    const trailing = page.getByRole('button', {
      name: 'More save options, tonal',
    })
    await trailing.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(trailing).toBeFocused()
  })

  test('the row mirrors in RTL', async ({ page }) => {
    await open(page, 'split-button', { rtl: true })
    const leadingBox = await box(
      page.getByRole('button', { name: 'Save' }).first(),
    )
    const trailingBox = await box(
      page.getByRole('button', { name: 'More save options, filled' }),
    )
    expect(leadingBox.x - (trailingBox.x + trailingBox.width)).toBeCloseTo(2, 0)
  })
})
