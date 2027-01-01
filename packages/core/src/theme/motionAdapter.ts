import type { NamedTransitions } from '@rootnative/inertia'
import type { BaseTheme } from './types'

interface Spring {
  tension: number
  friction: number
  mass: number
}

/**
 * The springs of a theme that has none. They are the values of the default
 * Material Design 3 theme, and a test in `material3` compares the two.
 *
 * Core keeps them because a component animates by the names of
 * {@link transitionsOf} under any theme, and under none. An unknown name moves
 * with another spring.
 */
const DEFAULT_SPRINGS = {
  springFastSpatial: { tension: 800, friction: 33.94, mass: 1 },
  springDefaultSpatial: { tension: 380, friction: 31.19, mass: 1 },
  springSlowSpatial: { tension: 200, friction: 22.63, mass: 1 },
  springFastEffects: { tension: 3800, friction: 123.29, mass: 1 },
  springDefaultEffects: { tension: 1600, friction: 80, mass: 1 },
  springSlowEffects: { tension: 800, friction: 56.57, mass: 1 },
} satisfies Record<string, Spring>

type Springs = Record<keyof typeof DEFAULT_SPRINGS, Spring>

/**
 * True when `motion` carries the six springs that {@link transitionsOf} reads.
 * It tests the shape, because the theme file of a CLI project has no other
 * mark. A theme of another design system has no `motion` group, or one of its
 * own shape.
 */
function hasSprings(motion: unknown): motion is Springs {
  if (typeof motion !== 'object' || motion === null) return false
  const tokens = motion as Record<string, Spring | undefined>
  return Object.keys(DEFAULT_SPRINGS).every(
    (name) => typeof tokens[name] === 'object',
  )
}

/** The named transitions that `ThemeProvider` gives to `<MotionConfig>`. */
export function transitionsOf(springs: Springs): NamedTransitions {
  return {
    'state-hover': { type: 'spring', ...springs.springFastEffects },
    'state-press': { type: 'spring', ...springs.springFastEffects },
    'state-focus': { type: 'spring', ...springs.springFastEffects },
    'spring-fast-spatial': { type: 'spring', ...springs.springFastSpatial },
    'spring-default-spatial': {
      type: 'spring',
      ...springs.springDefaultSpatial,
    },
    'spring-slow-spatial': { type: 'spring', ...springs.springSlowSpatial },
    'spring-fast-effects': { type: 'spring', ...springs.springFastEffects },
    'spring-default-effects': {
      type: 'spring',
      ...springs.springDefaultEffects,
    },
    'spring-slow-effects': { type: 'spring', ...springs.springSlowEffects },
  }
}

/**
 * The springs of a theme, `null` when it has none. A theme of another design
 * system can hold a Material Design 3 theme under its `material` key. The
 * components of that system read that theme, so its springs come first.
 */
export function springsOf(theme: BaseTheme): Springs | null {
  const material = theme.material as { motion?: unknown } | null | undefined
  if (hasSprings(material?.motion)) return material.motion
  return hasSprings(theme.motion) ? theme.motion : null
}

export const defaultTransitions = transitionsOf(DEFAULT_SPRINGS)
