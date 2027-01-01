import { renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { createDefaultTheme, defaultTheme } from '../provider/defaultTheme'
import { ThemeProvider } from '../provider/ThemeProvider'
import { useTheme } from '../provider/useTheme'
import type { RegisteredTheme, ThemeOf } from '../provider/useTheme'
import { darkTheme } from '../test-support/themes'
import { defineTheme } from '../theme/defineTheme'
import type { BaseTheme } from '../theme/types'

function wrapper({ children }: { children: ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>
}

let warnSpy: jest.SpyInstance

beforeEach(() => {
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  warnSpy.mockRestore()
})

describe('the default theme', () => {
  it('has no tokens, and warns one time when the app reads it', () => {
    const { result } = renderHook(() => useTheme(), { wrapper })
    expect(result.current === defaultTheme).toBe(true)
    expect(warnSpy).not.toHaveBeenCalled()

    expect({ ...result.current }).toEqual({ colors: {}, typography: {} })
    expect(result.current.colors.primary).toBeUndefined()
    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain(
      'no `ThemeProvider` above it has a `theme`',
    )
    expect(warnSpy.mock.calls[0][0]).toContain('/theming/#themeprovider')
  })

  it('is what an app with no provider gets', () => {
    const { result } = renderHook(() => useTheme())
    expect(result.current === defaultTheme).toBe(true)
  })

  it('warns one time when it is frozen', () => {
    const theme = Object.freeze(createDefaultTheme())
    void theme.colors
    void theme.typography
    expect(warnSpy).toHaveBeenCalledTimes(1)
  })

  it('gives a normal theme to a spread', () => {
    const copy = { ...createDefaultTheme() }
    expect(Object.getOwnPropertySymbols(copy)).toEqual([])
  })

  // A web bundler can leave `__DEV__` undefined.
  it.each([false, undefined])('is quiet when __DEV__ is %s', (value) => {
    const globals = globalThis as { __DEV__?: boolean }
    const dev = globals.__DEV__
    globals.__DEV__ = value
    const theme = createDefaultTheme()
    globals.__DEV__ = dev

    // The mark for a component family.
    expect(Symbol.for('rootnative.defaultTheme') in theme).toBe(true)
    expect({ ...theme }).toEqual({ colors: {}, typography: {} })
    expect(warnSpy).not.toHaveBeenCalled()
  })
})

describe('useTheme', () => {
  function darkWrapper({ children }: { children: ReactNode }) {
    return <ThemeProvider theme={darkTheme}>{children}</ThemeProvider>
  }

  it('returns a custom theme when provided', () => {
    const { result } = renderHook(() => useTheme(), {
      wrapper: darkWrapper,
    })
    expect(result.current).toBe(darkTheme)
    expect(warnSpy).not.toHaveBeenCalled()
  })

  it('has the type BaseTheme when it gets no type', () => {
    const { result } = renderHook(() => useTheme(), { wrapper: darkWrapper })
    const primary: string | undefined = result.current.colors.primary
    expect(primary).toBe(darkTheme.colors.primary)
    // @ts-expect-error `shape` is not a known group of `BaseTheme`
    expect(() => result.current.shape.cornerFull).toThrow()
  })
})

describe('ThemeProvider with custom theme', () => {
  interface CustomColors {
    [key: string]: string
    brand: string
    background: string
    text: string
  }

  interface CustomTypography {
    [key: string]: BaseTheme['typography'][string]
    heading: BaseTheme['typography'][string]
    body: BaseTheme['typography'][string]
  }

  interface CustomTheme extends BaseTheme {
    colors: CustomColors
    typography: CustomTypography
  }

  const customTheme = defineTheme<CustomTheme>({
    colors: {
      brand: '#FF6B00',
      background: '#FFFFFF',
      text: '#1A1A1A',
    },
    typography: {
      heading: {
        fontFamily: 'Inter',
        fontSize: 24,
        fontWeight: '700',
        lineHeight: 32,
        letterSpacing: 0,
      },
      body: {
        fontFamily: 'Inter',
        fontSize: 16,
        fontWeight: '400',
        lineHeight: 24,
        letterSpacing: 0.5,
      },
    },
    radius: { card: 12 },
  })

  it('provides a custom theme via ThemeProvider', () => {
    function customWrapper({ children }: { children: ReactNode }) {
      return <ThemeProvider theme={customTheme}>{children}</ThemeProvider>
    }

    const { result } = renderHook(() => useTheme<CustomTheme>(), {
      wrapper: customWrapper,
    })
    expect(result.current.colors.brand).toBe('#FF6B00')
    expect(result.current.typography.heading.fontSize).toBe(24)
  })

  it('defineTheme returns the same object', () => {
    expect(customTheme.colors.brand).toBe('#FF6B00')
    expect(customTheme.radius).toEqual({ card: 12 })
  })
})

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false

// This package registers no theme. A registration here would change the type
// of each `useTheme()` in the package, so the test gives `ThemeOf` the shape
// that an app registers.
describe('the registered theme type', () => {
  interface AppTheme extends BaseTheme {
    spacing: { md: number }
  }

  it('is the `theme` key of the register', () => {
    const registered: Equal<ThemeOf<{ theme: AppTheme }>, AppTheme> = true
    expect(registered).toBe(true)
  })

  it('is `BaseTheme` with no registration, or with a `theme` that is no theme', () => {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    const none: Equal<ThemeOf<{}>, BaseTheme> = true
    const noTheme: Equal<ThemeOf<{ theme: string }>, BaseTheme> = true
    const unregistered: Equal<RegisteredTheme, BaseTheme> = true
    expect([none, noTheme, unregistered]).toEqual([true, true, true])
  })

  it('is the default of `useTheme`, and a type parameter wins', () => {
    const plain: Equal<ReturnType<typeof useTheme>, RegisteredTheme> = true
    const explicit: Equal<
      ReturnType<typeof useTheme<AppTheme>>,
      AppTheme
    > = true
    expect([plain, explicit]).toEqual([true, true])
  })
})
