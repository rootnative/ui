import type { Page } from '@playwright/test'
import { box, expect, open, runtime, test } from './support'

// The parts of the home screen that change with the window width, or that
// move when a part above them does.
async function boxes(page: Page) {
  const parts = {
    title: page.getByRole('heading', { level: 2, name: 'Root Native UI' }),
    tagline: page.getByText('React Native components in your design.'),
    stats: page.getByText('license', { exact: true }),
    search: page.getByPlaceholder(/^Search \d+ components$/),
    category: page.getByLabel('Component category'),
    count: page.getByText(/^\d+ components$/),
    section: page.getByText('Foundations', { exact: true }).last(),
    card: page.getByRole('button', { name: 'Typography', exact: true }),
  }
  const result: Record<string, number[]> = {}
  for (const [name, part] of Object.entries(parts)) {
    const { x, y, width, height } = await box(part.filter({ visible: true }))
    result[name] = [x, y, width, height].map(Math.round)
  }
  return result
}

// One width for each layout: compact, medium, expanded, and large.
for (const width of [420, 700, 1000, 1280]) {
  test.describe(`Home screen in a window ${width} wide`, () => {
    test.use({ viewport: { width, height: 900 } })

    test('the HTML has the layout of the hydrated page', async ({
      page,
      browser,
    }) => {
      await open(page, '/')
      test.skip(
        (await runtime(page)) !== 'rootnative',
        'Only @rootnative/web writes the styles of each breakpoint as CSS.',
      )
      const hydrated = await boxes(page)

      const context = await browser.newContext({
        javaScriptEnabled: false,
        viewport: { width, height: 900 },
        locale: 'en-US',
      })
      try {
        const html = await context.newPage()
        await html.goto(page.url())
        expect(await boxes(html)).toEqual(hydrated)
      } finally {
        await context.close()
      }
    })
  })
}
