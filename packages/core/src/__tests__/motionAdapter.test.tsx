import { MotionConfig, useNamedTransitions } from '@rootnative/inertia'
import { renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import type { BaseTheme } from '../index'
import { ThemeProvider } from '../provider/ThemeProvider'
import { darkTheme } from '../test-support/themes'
import { defaultTransitions } from '../theme/motionAdapter'

/** The six springs. `springFastEffects` drives `state-hover`. */
const motionWith = (tension: number) => {
  const spring = { tension: 100, friction: 20, mass: 1 }
  return {
    springFastSpatial: spring,
    springDefaultSpatial: spring,
    springSlowSpatial: spring,
    springFastEffects: { tension, friction: 70, mass: 1 },
    springDefaultEffects: spring,
    springSlowEffects: spring,
  }
}
/** A theme with the springs. The tension names it in `state-hover`. */
const themeWith = (tension: number): BaseTheme => ({
  ...darkTheme,
  motion: motionWith(tension),
})

describe('ThemeProvider motion registration', () => {
  it('registers the named transitions for descendants', () => {
    function wrapper({ children }: { children: ReactNode }) {
      return <ThemeProvider theme={themeWith(1111)}>{children}</ThemeProvider>
    }
    const { result } = renderHook(() => useNamedTransitions(), { wrapper })
    expect(Object.keys(result.current).sort()).toEqual([
      'spring-default-effects',
      'spring-default-spatial',
      'spring-fast-effects',
      'spring-fast-spatial',
      'spring-slow-effects',
      'spring-slow-spatial',
      'state-focus',
      'state-hover',
      'state-press',
    ])
  })

  it('registers the provided theme motion tokens, not the defaults', () => {
    function wrapper({ children }: { children: ReactNode }) {
      return <ThemeProvider theme={themeWith(1234)}>{children}</ThemeProvider>
    }
    const { result } = renderHook(() => useNamedTransitions(), { wrapper })
    expect(result.current['state-hover']).toMatchObject({
      tension: 1234,
      friction: 70,
    })
  })

  it('registers the default springs with no theme', () => {
    const { result } = renderHook(() => useNamedTransitions(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ThemeProvider>{children}</ThemeProvider>
      ),
    })
    expect(result.current).toEqual(defaultTransitions)
  })

  it('keeps the names of a parent provider with no theme of its own', () => {
    const { result } = renderHook(() => useNamedTransitions(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ThemeProvider theme={themeWith(3333)}>
          <ThemeProvider>{children}</ThemeProvider>
        </ThemeProvider>
      ),
    })
    expect(result.current['state-hover']).toMatchObject({ tension: 3333 })
  })

  describe('for a theme of another design system', () => {
    const ownTheme: BaseTheme = {
      colors: { brand: '#FF6B00' },
      typography: {},
      motion: { fast: 100 },
    }
    const namesUnder = (
      wrapper: (props: { children: ReactNode }) => ReactNode,
    ) => renderHook(() => useNamedTransitions(), { wrapper }).result.current

    it('registers the default names', () => {
      expect(
        namesUnder(({ children }) => (
          <ThemeProvider theme={ownTheme}>{children}</ThemeProvider>
        )),
      ).toEqual(defaultTransitions)
    })

    it('registers the names of the theme under the `material` key', () => {
      const theme = { ...ownTheme, material: themeWith(1111) }

      expect(
        namesUnder(({ children }) => (
          <ThemeProvider theme={theme}>{children}</ThemeProvider>
        ))['state-hover'],
      ).toMatchObject({ tension: 1111 })
    })

    it('takes the `material` key before springs on the root', () => {
      const theme = {
        ...ownTheme,
        motion: motionWith(2222),
        material: themeWith(1111),
      }

      expect(
        namesUnder(({ children }) => (
          <ThemeProvider theme={theme}>{children}</ThemeProvider>
        ))['state-hover'],
      ).toMatchObject({ tension: 1111 })
    })

    it.each([['a string'], [null], [{ motion: { fast: 1 } }]])(
      'registers the defaults when the `material` key holds %p',
      (material) => {
        expect(
          namesUnder(({ children }) => (
            <ThemeProvider theme={{ ...ownTheme, material }}>
              {children}
            </ThemeProvider>
          )),
        ).toEqual(defaultTransitions)
      },
    )

    it('keeps the names of a parent provider', () => {
      expect(
        namesUnder(({ children }) => (
          <ThemeProvider theme={themeWith(3333)}>
            <ThemeProvider theme={ownTheme}>{children}</ThemeProvider>
          </ThemeProvider>
        ))['state-hover'],
      ).toMatchObject({ tension: 3333 })
    })

    it('keeps a name that a MotionConfig sets above it, and adds the others', () => {
      const names = namesUnder(({ children }) => (
        <MotionConfig
          transitions={{ 'state-hover': { type: 'timing', duration: 90 } }}
        >
          <ThemeProvider theme={ownTheme}>{children}</ThemeProvider>
        </MotionConfig>
      ))

      expect(names['state-hover']).toEqual({ type: 'timing', duration: 90 })
      expect(names['spring-fast-spatial']).toEqual(
        defaultTransitions['spring-fast-spatial'],
      )
    })
  })
})
