import type { Locator, Page } from '@playwright/test'
import { box, expect, open, pressKeyOn, test } from './support'

/** Waits until the corner spring of a row ends at these sizes. */
async function expectCorners(row: Locator, top: number, bottom: number) {
  await expect(row).toHaveCSS('border-top-left-radius', `${top}px`)
  await expect(row).toHaveCSS('border-top-right-radius', `${top}px`)
  await expect(row).toHaveCSS('border-bottom-right-radius', `${bottom}px`)
  await expect(row).toHaveCSS('border-bottom-left-radius', `${bottom}px`)
}

const color = (locator: Locator, property: 'color' | 'backgroundColor') =>
  locator.evaluate((node, key) => getComputedStyle(node)[key], property)

const settings = (page: Page) => ({
  account: page.getByRole('button', { name: /^Account/ }),
  sound: page.getByRole('switch', { name: /^Sound/ }),
  storage: page.getByRole('button', { name: /^Storage/ }),
})

test.describe('Segmented list', () => {
  test('the rows have a 2px gap and larger outer corners', async ({ page }) => {
    await open(page, 'list')
    const { account, sound, storage } = settings(page)
    await expectCorners(account, 16, 4)
    await expectCorners(sound, 4, 4)
    await expectCorners(storage, 4, 16)

    const [first, second, third] = [
      await box(account),
      await box(sound),
      await box(storage),
    ]
    expect(second.y - (first.y + first.height)).toBeCloseTo(2, 1)
    expect(third.y - (second.y + second.height)).toBeCloseTo(2, 1)
  })

  test('the corners follow hover, press and keyboard focus', async ({
    page,
  }) => {
    await open(page, 'list')
    const { account, sound } = settings(page)
    await sound.hover()
    await expectCorners(sound, 12, 12)
    await page.mouse.down()
    await expectCorners(sound, 16, 16)
    await page.mouse.up()
    await expectCorners(sound, 12, 12)
    await page.mouse.move(0, 0)
    await expectCorners(sound, 4, 4)

    await account.focus()
    await page.keyboard.press('Tab')
    await expect(sound).toBeFocused()
    await expectCorners(sound, 16, 16)
    await expectCorners(account, 16, 4)
  })

  test('the leading icon is on the right in RTL', async ({ page }) => {
    // Through the app, so the screen renders in RTL. On react-native-web a
    // direct load keeps the inline margins of the LTR export.
    await open(page, 'divider', { rtl: true })
    await page.getByRole('button', { name: 'Previous: List' }).click()
    const { account } = settings(page)
    await expect(account).toBeVisible()
    const row = await box(account)
    const text = await box(account.getByText('Account', { exact: true }))
    const icons = account.locator('[aria-hidden="true"]')
    const leading = await box(icons.first())
    const trailing = await box(icons.last())
    expect(row.x + row.width - (leading.x + leading.width)).toBeCloseTo(16, 0)
    expect(leading.x - (text.x + text.width)).toBeCloseTo(12, 0)
    expect(trailing.x - row.x).toBeCloseTo(16, 0)
  })

  test('a custom row takes its place and leaves the press to its content', async ({
    page,
  }) => {
    await open(page, 'list')
    const row = page.getByTestId('volume-row')
    const vibrate = page.getByRole('switch', { name: 'Vibrate' })
    await expectCorners(row, 16, 4)
    await expectCorners(vibrate, 4, 16)
    expect(await color(row, 'backgroundColor')).toBe(
      await color(vibrate, 'backgroundColor'),
    )
    const slider = page.getByRole('slider', { name: 'Volume' })
    await pressKeyOn(slider, 'ArrowRight')
    await expect(row.getByText('50%')).toBeVisible()
  })
})

test.describe('Selected items', () => {
  test('a click moves the single choice', async ({ page }) => {
    await open(page, 'list')
    const group = page.getByRole('radiogroup', { name: 'Ringtone' })
    const chime = group.getByRole('radio', { name: 'Chime' })
    const marimba = group.getByRole('radio', { name: 'Marimba' })
    await expect(chime).toHaveAttribute('aria-checked', 'true')
    await expectCorners(chime, 16, 16)
    await expectCorners(marimba, 4, 4)
    const selectedFill = await color(chime, 'backgroundColor')
    const plainFill = await color(marimba, 'backgroundColor')
    expect(selectedFill).not.toBe(plainFill)

    await marimba.click()
    await page.mouse.move(0, 0)
    await expect(marimba).toHaveAttribute('aria-checked', 'true')
    await expect(chime).toHaveAttribute('aria-checked', 'false')
    await expect(marimba).toHaveCSS('background-color', selectedFill)
    await expect(chime).toHaveCSS('background-color', plainFill)
    await expectCorners(marimba, 16, 16)
    await expectCorners(chime, 16, 4)
  })

  test('Space toggles one of many choices', async ({ page }) => {
    await open(page, 'list')
    const group = page.getByRole('group', { name: 'Topics' })
    const travel = group.getByRole('checkbox', { name: 'Travel' })
    await expect(travel).toHaveAttribute('aria-checked', 'false')
    await pressKeyOn(travel, 'Space')
    await expect(travel).toHaveAttribute('aria-checked', 'true')
    await expect(
      group.getByRole('checkbox', { name: 'Sport' }),
    ).toHaveAttribute('aria-checked', 'true')
    await pressKeyOn(travel, 'Space')
    await expect(travel).toHaveAttribute('aria-checked', 'false')
  })
})
