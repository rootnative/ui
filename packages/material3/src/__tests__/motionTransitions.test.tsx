import { ThemeProvider } from '@rootnative/core'
import type { ThemeProviderProps } from '@rootnative/core'
import { useNamedTransitions } from '@rootnative/inertia'
import type { TransitionName } from '@rootnative/inertia'
import { renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { darkTheme, lightTheme, motionTransitions } from '../theme'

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

// Core can't import this package, so it has its own copy of the names and of
// the default springs.
describe('the names that ThemeProvider registers', () => {
  const namesUnder = (theme?: ThemeProviderProps['theme']) =>
    renderHook(() => useNamedTransitions(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ThemeProvider {...(theme && { theme })}>{children}</ThemeProvider>
      ),
    }).result.current

  it('are the ones of motionTransitions for an MD3 theme', () => {
    const { motion } = lightTheme
    const theme = {
      ...lightTheme,
      motion: {
        ...motion,
        springFastSpatial: { tension: 1, friction: 1, mass: 1 },
        springDefaultSpatial: { tension: 2, friction: 1, mass: 1 },
        springSlowSpatial: { tension: 3, friction: 1, mass: 1 },
        springFastEffects: { tension: 4, friction: 1, mass: 1 },
        springDefaultEffects: { tension: 5, friction: 1, mass: 1 },
        springSlowEffects: { tension: 6, friction: 1, mass: 1 },
      },
    }
    expect(namesUnder(theme)).toEqual(motionTransitions(theme.motion))
  })

  // The type check reads the built types of core here.
  it('are types too, so a typo is a compile error', () => {
    const names: TransitionName[] = ['state-hover', 'spring-fast-spatial']
    // @ts-expect-error No provider registers this name.
    names.push('state-hoover')
    expect(names).toHaveLength(3)
  })

  it.each([
    ['no theme', undefined],
    ['a theme of another design system', { colors: {}, typography: {} }],
  ])('have the springs of the default MD3 theme under %s', (_, theme) => {
    expect(namesUnder(theme)).toEqual(motionTransitions(lightTheme.motion))
  })
})
