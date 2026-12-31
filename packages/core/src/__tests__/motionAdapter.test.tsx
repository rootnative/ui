import { MotionConfig, useNamedTransitions } from '@rootnative/inertia'
import { renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import type { BaseTheme } from '../index'
import { ThemeProvider } from '../provider/ThemeProvider'
import { darkTheme } from '../theme/dark'
import { lightTheme } from '../theme/light'
import {
  defaultMotionTransitions,
  motionTransitions,
} from '../theme/motionAdapter'

describe('motionTransitions', () => {
  const transitions = motionTransitions(lightTheme.motion)

  it('rides the state layers on the fast-effects spring (MD3 Expressive)', () => {
    for (const name of ['state-hover', 'state-press', 'state-focus'] as const) {
      expect(transitions[name]).toEqual({
        type: 'spring',
        ...lightTheme.motion.springFastEffects,
      })
    }
  })

  it('exposes the spring tokens verbatim', () => {
    expect(transitions['spring-fast-spatial']).toEqual({
      type: 'spring',
      tension: 800,
      friction: 33.94,
      mass: 1,
    })
    expect(transitions['spring-default-spatial']).toEqual({
      type: 'spring',
      tension: 380,
      friction: 31.19,
      mass: 1,
    })
    expect(transitions['spring-slow-spatial']).toEqual({
      type: 'spring',
      tension: 200,
      friction: 22.63,
      mass: 1,
    })
    expect(transitions['spring-fast-effects']).toEqual({
      type: 'spring',
      tension: 3800,
      friction: 123.29,
      mass: 1,
    })
    expect(transitions['spring-default-effects']).toEqual({
      type: 'spring',
      tension: 1600,
      friction: 80,
      mass: 1,
    })
    expect(transitions['spring-slow-effects']).toEqual({
      type: 'spring',
      tension: 800,
      friction: 56.57,
      mass: 1,
    })
  })

  it('keeps the effects springs critically damped (no overshoot)', () => {
    const effects = [
      lightTheme.motion.springFastEffects,
      lightTheme.motion.springDefaultEffects,
      lightTheme.motion.springSlowEffects,
    ]
    for (const spring of effects) {
      const dampingRatio =
        spring.friction / (2 * Math.sqrt(spring.tension * spring.mass))
      expect(dampingRatio).toBeCloseTo(1, 2)
    }
  })

  it('uses identical spring tokens in light and dark themes', () => {
    const names = [
      'springFastSpatial',
      'springDefaultSpatial',
      'springSlowSpatial',
      'springFastEffects',
      'springDefaultEffects',
      'springSlowEffects',
    ] as const
    for (const name of names) {
      expect(darkTheme.motion[name]).toEqual(lightTheme.motion[name])
    }
  })
})

describe('ThemeProvider motion registration', () => {
  it('registers the named transitions for descendants', () => {
    function wrapper({ children }: { children: ReactNode }) {
      return <ThemeProvider theme={lightTheme}>{children}</ThemeProvider>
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
    const customTheme = {
      ...darkTheme,
      motion: {
        ...darkTheme.motion,
        springFastEffects: { tension: 1234, friction: 70, mass: 1 },
      },
    }
    function wrapper({ children }: { children: ReactNode }) {
      return <ThemeProvider theme={customTheme}>{children}</ThemeProvider>
    }
    const { result } = renderHook(() => useNamedTransitions(), { wrapper })
    expect(result.current['state-hover']).toMatchObject({
      tension: 1234,
      friction: 70,
    })
  })

  it('registers the default MD3 springs with no theme', () => {
    const { result } = renderHook(() => useNamedTransitions(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ThemeProvider>{children}</ThemeProvider>
      ),
    })
    expect(result.current).toEqual(motionTransitions(lightTheme.motion))
  })

  it('keeps the names of a parent provider with no theme of its own', () => {
    const parent = {
      ...lightTheme,
      motion: {
        ...lightTheme.motion,
        springFastEffects: { tension: 3333, friction: 70, mass: 1 },
      },
    }
    const { result } = renderHook(() => useNamedTransitions(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ThemeProvider theme={parent}>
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
    /** `springFastEffects` drives `state-hover`, so the tension names it. */
    const motionWith = (tension: number) => ({
      ...lightTheme.motion,
      springFastEffects: { tension, friction: 70, mass: 1 },
    })
    const materialWith = (tension: number) => ({
      ...lightTheme,
      motion: motionWith(tension),
    })
    const namesUnder = (
      wrapper: (props: { children: ReactNode }) => ReactNode,
    ) => renderHook(() => useNamedTransitions(), { wrapper }).result.current

    it('registers the default MD3 names', () => {
      expect(
        namesUnder(({ children }) => (
          <ThemeProvider theme={ownTheme}>{children}</ThemeProvider>
        )),
      ).toEqual(defaultMotionTransitions)
    })

    it('registers the names of the theme under the `material` key', () => {
      const theme = { ...ownTheme, material: materialWith(1111) }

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
        material: materialWith(1111),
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
        ).toEqual(defaultMotionTransitions)
      },
    )

    it('keeps the names of a parent provider', () => {
      expect(
        namesUnder(({ children }) => (
          <ThemeProvider theme={materialWith(3333)}>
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
        defaultMotionTransitions['spring-fast-spatial'],
      )
    })
  })
})
