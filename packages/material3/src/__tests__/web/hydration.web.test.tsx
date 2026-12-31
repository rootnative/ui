/**
 * Static-export hydration, for anything that resolves a breakpoint, reads
 * the window size, or follows the system color scheme.
 *
 * A static export renders on a server with no DOM, where react-native-web's
 * `Dimensions` is fixed at `width: 0` — so every breakpoint resolves to
 * `compact` and that is what ships in the HTML. The client knows the real
 * width on its very first render, so a naive hook disagrees with the markup
 * it is hydrating.
 *
 * **React does not repair that.** Measured here against React 19.2.3 by the
 * first test below: the server's `class` attribute is adopted and kept, and
 * `onRecoverableError` never fires. There is no console signal and no crash —
 * a tablet simply keeps the phone layout. That silence is why this file
 * exists rather than a note in the docs.
 *
 * `useWindowDimensions` from `@rootnative/core` therefore reports the
 * server's 0 by 0 window for exactly as long as the client is hydrating, then
 * switches on the re-render React schedules after. `useBreakpoint` reads it,
 * so it reports `compact` for the same span. `ThemeProvider` reads the same
 * flag and resolves `mode="system"` to light for that span, because the
 * server has no `matchMedia` and react-native-web reports light there.
 *
 * This is unobservable in the native project: there is no hydration there at
 * all, so `Grid` renders its measured columns and every assertion passes
 * whether or not the hook is safe.
 */
import { ThemeProvider, useTheme, useWindowDimensions } from '@rootnative/core'
import { darkTheme, lightTheme } from '@rootnative/core/material'
import { THEME_READY_ATTRIBUTE } from '@rootnative/core/static-export'
import { act } from 'react'
import { Text, View } from 'react-native'
import { Icon } from '../../icon'
import { Layout } from '../../layout'
import { Grid } from '../../layout/Grid'
import { mdiResolver } from '../../mdi'

/**
 * Whether the icon font counts as loaded when an icon mounts. The export
 * server does no dynamic font loading, so it counts as loaded there; the
 * client starts without it.
 */
const mockFont = { loaded: true }

/**
 * Replaces the setup-file mock for this file only. It keeps the font state
 * logic of `createIconSet` in `@react-native-vector-icons/common` 13.0.3
 * (`lib/module/create-icon-set.js`): the glyph is `''` until the font loads,
 * and a missing name is `''` too. The real package cannot show the mismatch
 * under jsdom, because it has no Expo modules there and never loads a font.
 */
jest.mock('@react-native-vector-icons/material-design-icons', () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const React = require('react')
  const { Text: RNText } = require('react-native')
  /* eslint-enable @typescript-eslint/no-require-imports */
  function MaterialDesignIcons({
    name,
    size,
    color,
  }: {
    name?: string
    size?: number
    color?: string
  }) {
    const [isFontLoaded, setIsFontLoaded] = React.useState(mockFont.loaded)
    React.useEffect(() => {
      if (!isFontLoaded) {
        Promise.resolve().then(() => setIsFontLoaded(true))
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    const glyph = isFontLoaded && name ? `glyph:${name}` : ''
    return React.createElement(
      RNText,
      { testID: 'mdi', style: { fontSize: size, color } },
      glyph,
    )
  }
  return { __esModule: true, MaterialDesignIcons }
})

interface NodeChannel {
  port1: { close(): void }
  port2: { close(): void }
}

const openChannels: NodeChannel[] = []

/**
 * The browser build of `react-dom/server` opens a `MessageChannel` when the
 * module loads and listens on `port1`. A Node `MessagePort` with a listener
 * keeps the process alive, so without this a run of this file alone passes
 * and never exits. The full suite exits only because Jest ends its workers.
 */
afterAll(() => {
  for (const channel of openChannels.splice(0)) {
    channel.port1.close()
    channel.port2.close()
  }
})

/** jsdom supplies none of what `react-dom/server` needs. */
function loadReactDom() {
  const g = globalThis as Record<string, unknown>
  /* eslint-disable @typescript-eslint/no-require-imports */
  const NodeMessageChannel = require('node:worker_threads').MessageChannel
  g.MessageChannel = class extends NodeMessageChannel {
    constructor() {
      super()
      openChannels.push(this as unknown as NodeChannel)
    }
  }
  const util = require('node:util')
  g.TextEncoder ??= util.TextEncoder
  g.TextDecoder ??= util.TextDecoder
  g.ReadableStream ??= require('node:stream/web').ReadableStream
  return {
    renderToString: require('react-dom/server').renderToString,
    hydrateRoot: require('react-dom/client').hydrateRoot,
  }
  /* eslint-enable @typescript-eslint/no-require-imports */
}

/** The `width` of the first cell, as a percentage. */
function cellWidth(host: HTMLElement): string | undefined {
  const cell = host.querySelector<HTMLElement>('div > div > div')
  return cell?.style.width || undefined
}

it('React 19 keeps a mismatched server attribute and reports nothing', async () => {
  const { renderToString, hydrateRoot } = loadReactDom()
  const Box = ({ wide }: { wide: boolean }) => (
    <div className={wide ? 'cols-2' : 'cols-1'}>content</div>
  )

  const host = document.createElement('div')
  host.innerHTML = renderToString(<Box wide={false} />)
  document.body.appendChild(host)

  const errors: unknown[] = []
  await act(async () => {
    hydrateRoot(host, <Box wide />, {
      onRecoverableError: (e: unknown) => errors.push(e),
    })
  })

  // Both halves matter. If React ever starts repairing this, the premise
  // behind `useBreakpoint`'s hydration handling is gone and this fails first.
  expect((host.firstElementChild as HTMLElement).className).toBe('cols-1')
  expect(errors).toHaveLength(0)
})

/**
 * Move jsdom to a real viewport and tell react-native-web about it.
 *
 * jsdom performs no layout, so `documentElement.clientWidth` is `0` — the
 * same value the export server reports. Without this the client and the
 * "server" agree by accident and the test below passes whether or not the
 * hook is hydration-safe.
 */
function widenViewportTo(width: number) {
  Object.defineProperty(document.documentElement, 'clientWidth', {
    value: width,
    configurable: true,
  })
  Object.defineProperty(document.documentElement, 'clientHeight', {
    value: 900,
    configurable: true,
  })
  window.dispatchEvent(new Event('resize'))
}

afterEach(() => widenViewportTo(0))

it('Grid hydrates a tablet against compact markup without stranding it', async () => {
  const { renderToString, hydrateRoot } = loadReactDom()
  const ui = (
    <ThemeProvider>
      <Grid columns={{ compact: 1, medium: 2, expanded: 4 }}>
        <Text>A</Text>
        <Text>B</Text>
      </Grid>
    </ThemeProvider>
  )

  // The export server has no DOM, so it measures width 0 → one column.
  widenViewportTo(0)
  const host = document.createElement('div')
  host.innerHTML = renderToString(ui)
  document.body.appendChild(host)
  expect(cellWidth(host)).toBe('100%')

  // The visitor is on a 1280px screen — `expanded`, four columns.
  widenViewportTo(1280)

  const errors: unknown[] = []
  await act(async () => {
    hydrateRoot(host, ui, {
      onRecoverableError: (e: unknown) => errors.push(e),
    })
  })

  // Hydration reproduced the compact markup, so nothing mismatched, and the
  // re-render React schedules afterwards moved it to the measured breakpoint.
  // Without the gate the client renders 25% against 100% markup, React keeps
  // the server value (test one above), and the tablet is stuck at one column.
  expect(errors).toHaveLength(0)
  expect(cellWidth(host)).toBe('25%')
})

/**
 * A layout that needs a number rather than a size class: a hero whose height
 * is a fraction of the window width. With the `react-native` hook the export
 * kept a 0 high hero on a 1440 wide screen.
 */
function Hero() {
  const { width } = useWindowDimensions()
  const heroStyle = { height: width / 2 }
  return <View testID="hero" style={heroStyle} />
}

it('useWindowDimensions hydrates a wide window against 0 wide markup', async () => {
  const { renderToString, hydrateRoot } = loadReactDom()
  const heroHeight = (host: HTMLElement) =>
    host.querySelector<HTMLElement>('[data-testid="hero"]')?.style.height

  widenViewportTo(0)
  const host = document.createElement('div')
  host.innerHTML = renderToString(<Hero />)
  document.body.appendChild(host)
  expect(heroHeight(host)).toBe('0px')

  widenViewportTo(1280)

  const errors: unknown[] = []
  await act(async () => {
    hydrateRoot(host, <Hero />, {
      onRecoverableError: (e: unknown) => errors.push(e),
    })
  })

  // With the `react-native` hook the client renders 640px against 0px
  // markup, React keeps the 0px, and the hero stays collapsed.
  expect(errors).toHaveLength(0)
  expect(heroHeight(host)).toBe('640px')
})

const DARK_QUERY = '(prefers-color-scheme: dark)'

/**
 * Set what react-native-web's `Appearance` reads. The web setup file returns
 * one shared object per query, and `Appearance` holds the one it got when it
 * loaded, so this changes the scheme for every later read.
 */
function preferDark(dark: boolean) {
  const query = window.matchMedia(DARK_QUERY) as { matches: boolean }
  query.matches = dark
}

afterEach(() => preferDark(false))

/** The color the way the DOM reports it, so a hex token compares equal. */
function cssColor(color: string): string {
  const probe = document.createElement('div')
  probe.style.backgroundColor = color
  return probe.style.backgroundColor
}

function Page() {
  const { colors } = useTheme()
  const pageStyle = { backgroundColor: colors.background }
  return <View testID="page" style={pageStyle} />
}

it("ThemeProvider hydrates mode='system' in a dark browser against light markup", async () => {
  const { renderToString, hydrateRoot } = loadReactDom()
  const pageColor = (host: HTMLElement) =>
    host.querySelector<HTMLElement>('[data-testid="page"]')?.style
      .backgroundColor
  const ui = (
    <ThemeProvider theme={{ light: lightTheme, dark: darkTheme }}>
      <Page />
    </ThemeProvider>
  )

  // The export server has no `matchMedia`, so react-native-web reports light.
  preferDark(false)
  const host = document.createElement('div')
  host.innerHTML = renderToString(ui)
  document.body.appendChild(host)
  expect(pageColor(host)).toBe(cssColor(lightTheme.colors.background))

  preferDark(true)

  const errors: unknown[] = []
  await act(async () => {
    hydrateRoot(host, ui, {
      onRecoverableError: (e: unknown) => errors.push(e),
    })
  })

  // With the `react-native` hook the client renders dark against light
  // markup, React keeps the light style, and the page stays light.
  expect(errors).toHaveLength(0)
  expect(pageColor(host)).toBe(cssColor(darkTheme.colors.background))
})

/**
 * The MD3 default follows the scheme of the provider. A read of the browser
 * scheme here would render dark tokens on the hydration render, and React
 * then keeps the light ones of the server.
 */
it('an MD3 component under another design system hydrates its default', async () => {
  const { renderToString, hydrateRoot } = loadReactDom()
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  const layoutColor = (host: HTMLElement) =>
    host.querySelector<HTMLElement>('[data-testid="layout"]')?.style
      .backgroundColor
  const other = (ink: string) => ({ colors: { ink }, typography: {} })
  const ui = (
    <ThemeProvider theme={{ light: other('#111111'), dark: other('#EEEEEE') }}>
      <Layout testID="layout" />
    </ThemeProvider>
  )

  preferDark(false)
  const host = document.createElement('div')
  host.innerHTML = renderToString(ui)
  document.body.appendChild(host)
  expect(layoutColor(host)).toBe(cssColor(lightTheme.colors.background))

  preferDark(true)

  const errors: unknown[] = []
  await act(async () => {
    hydrateRoot(host, ui, {
      onRecoverableError: (e: unknown) => errors.push(e),
    })
  })
  errorSpy.mockRestore()

  expect(errors).toHaveLength(0)
  expect(layoutColor(host)).toBe(cssColor(darkTheme.colors.background))
})

/**
 * `schemeGuardCss` hides the page from a dark-scheme reader until this stamp.
 * A stamp on the hydration render would show the light server colors, which
 * is the flash the guard exists to hide.
 */
it('ThemeProvider stamps the ready attribute only when the dark theme is on screen', async () => {
  const { renderToString, hydrateRoot } = loadReactDom()
  const pageColor = (host: HTMLElement) =>
    host.querySelector<HTMLElement>('[data-testid="page"]')?.style
      .backgroundColor
  const ui = (
    <ThemeProvider theme={{ light: lightTheme, dark: darkTheme }}>
      <Page />
    </ThemeProvider>
  )
  const html = document.documentElement
  // The earlier tests in this file mount a ThemeProvider in the same document.
  html.removeAttribute(THEME_READY_ATTRIBUTE)

  preferDark(false)
  const host = document.createElement('div')
  host.innerHTML = renderToString(ui)
  document.body.appendChild(host)
  expect(html.hasAttribute(THEME_READY_ATTRIBUTE)).toBe(false)

  preferDark(true)

  const colorsAtStamp: Array<string | undefined> = []
  const setAttribute = html.setAttribute.bind(html)
  const spy = jest
    .spyOn(html, 'setAttribute')
    .mockImplementation((name: string, value: string) => {
      if (name === THEME_READY_ATTRIBUTE) colorsAtStamp.push(pageColor(host))
      setAttribute(name, value)
    })

  try {
    await act(async () => {
      hydrateRoot(host, ui)
    })
  } finally {
    spy.mockRestore()
    html.removeAttribute(THEME_READY_ATTRIBUTE)
  }

  expect(colorsAtStamp).toEqual([cssColor(darkTheme.colors.background)])
})

afterEach(() => {
  mockFont.loaded = true
})

it('mdiResolver hydrates an icon whose font is not loaded on the client', async () => {
  const { renderToString, hydrateRoot } = loadReactDom()
  const glyph = (host: HTMLElement) =>
    host.querySelector('[data-testid="mdi"]')?.textContent
  const ui = (
    <ThemeProvider iconResolver={mdiResolver}>
      <Icon source="star" />
    </ThemeProvider>
  )

  mockFont.loaded = true
  const host = document.createElement('div')
  host.innerHTML = renderToString(ui)
  document.body.appendChild(host)
  expect(glyph(host)).toBe('')

  mockFont.loaded = false

  const errors: unknown[] = []
  await act(async () => {
    hydrateRoot(host, ui, {
      onRecoverableError: (e: unknown) => errors.push(e),
    })
  })
  // The font load resolves after the render that follows hydration.
  await act(async () => {})

  // With the name passed on the server the HTML holds the glyph, the client
  // renders '' until the font loads, and React renders the tree again
  // (error #418).
  expect(errors).toHaveLength(0)
  expect(glyph(host)).toBe('glyph:star')
})
