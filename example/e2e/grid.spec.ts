import type { Locator, Page } from '@playwright/test'
import { expect, open, runtime, test } from './support'

type CellBox = { x: number; y: number; width: number }

// The cells of the grid that comes after a title on the layout screen.
const cellsAfter = (page: Page, title: string) =>
  page
    .getByText(title, { exact: true })
    .locator('xpath=following-sibling::*[1]/*')

const boxesOf = (cells: Locator) =>
  cells.evaluateAll((nodes) =>
    nodes.map((node) => {
      const rect = node.getBoundingClientRect()
      const round = (value: number) => Math.round(value * 100) / 100
      return { x: round(rect.x), y: round(rect.y), width: round(rect.width) }
    }),
  )

async function grids(page: Page) {
  return {
    responsive: await boxesOf(cellsAfter(page, 'Grid — Responsive Columns')),
    spanning: await boxesOf(cellsAfter(page, 'Grid — Spanning Cells')),
  }
}

const columnsOf = (cells: CellBox[]) =>
  cells.filter((cell) => cell.y === cells[0].y).length

// A font that loads with the script moves the rows, so only the horizontal
// geometry is compared. The columns come from it.
const horizontal = (cells: CellBox[]) =>
  cells.map(({ x, width }) => ({ x, width }))

// The layout screen has `columns={{ compact: 2, medium: 3, expanded: 4 }}`,
// and a `span={{ compact: 12, medium: 6 }}` cell under the 8 + 4 row of a
// 12-column grid.
const WIDTHS = [
  { width: 390, columns: 2, spanShare: 1 },
  { width: 700, columns: 3, spanShare: 0.5 },
  { width: 1000, columns: 4, spanShare: 0.5 },
]

for (const { width, columns, spanShare } of WIDTHS) {
  test.describe(`Grid in a window ${width} wide`, () => {
    test.use({ viewport: { width, height: 800 } })

    test('hydrates to the columns of the window width', async ({ page }) => {
      await open(page, 'layout')
      const { responsive, spanning } = await grids(page)
      expect(responsive).toHaveLength(4)
      expect(columnsOf(responsive)).toBe(columns)
      const rowWidth = spanning[0].width + spanning[1].width
      expect(spanning[2].width / rowWidth).toBeCloseTo(spanShare, 2)
    })

    test('the HTML has the cell boxes of the hydrated page', async ({
      page,
      browser,
    }) => {
      await open(page, 'layout')
      test.skip(
        (await runtime(page)) !== 'rootnative',
        'Only @rootnative/web writes the widths of each breakpoint as CSS.',
      )
      const hydrated = await grids(page)

      const context = await browser.newContext({
        javaScriptEnabled: false,
        viewport: { width, height: 800 },
        locale: 'en-US',
      })
      try {
        const html = await context.newPage()
        await html.goto(page.url())
        const before = await grids(html)
        expect(horizontal(before.responsive)).toEqual(
          horizontal(hydrated.responsive),
        )
        expect(horizontal(before.spanning)).toEqual(
          horizontal(hydrated.spanning),
        )
      } finally {
        await context.close()
      }
    })
  })
}
