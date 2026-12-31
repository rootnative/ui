import type { NamedTransitions } from '@rootnative/inertia'
import type { Motion } from './types'

type SpringTokens = Pick<
  Motion,
  | 'springFastSpatial'
  | 'springDefaultSpatial'
  | 'springSlowSpatial'
  | 'springFastEffects'
  | 'springDefaultEffects'
  | 'springSlowEffects'
>

/**
 * Map a theme's motion tokens into inertia's named-transition registry.
 * `ThemeProvider` registers the same names from the theme it gets. Use this
 * for a `<MotionConfig transitions>` that has no `ThemeProvider` above it.
 *
 * The state-layer names encode the library's interaction motion policy —
 * per MD3 Expressive, state-layer color/opacity feedback rides the
 * fast-effects spring (small-element effects, critically damped). The
 * spring names expose the theme's `MotionSpring` tokens verbatim.
 */
export function motionTransitions(motion: SpringTokens): NamedTransitions {
  return {
    'state-hover': { type: 'spring', ...motion.springFastEffects },
    'state-press': { type: 'spring', ...motion.springFastEffects },
    'state-focus': { type: 'spring', ...motion.springFastEffects },
    'spring-fast-spatial': { type: 'spring', ...motion.springFastSpatial },
    'spring-default-spatial': {
      type: 'spring',
      ...motion.springDefaultSpatial,
    },
    'spring-slow-spatial': { type: 'spring', ...motion.springSlowSpatial },
    'spring-fast-effects': { type: 'spring', ...motion.springFastEffects },
    'spring-default-effects': {
      type: 'spring',
      ...motion.springDefaultEffects,
    },
    'spring-slow-effects': { type: 'spring', ...motion.springSlowEffects },
  }
}
