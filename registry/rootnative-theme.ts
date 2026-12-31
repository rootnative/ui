// The Material Design 3 theme of this project. The Root Native CLI wrote this
// file one time. It's yours: no CLI command changes it, so edit the values as
// you like. The copied components read the token names, so keep those.
import type { BaseTheme, TypographyToken } from '@rootnative/core'

/**
 * Material Design 3 theme object containing all design tokens.
 * Access via `useTheme()` hook or pass to `ThemeProvider`.
 *
 * @see https://m3.material.io/foundations/design-tokens
 */
export interface MaterialTheme extends BaseTheme {
  colors: Colors
  typography: Typography
  shape: Shape
  spacing: Spacing
  stateLayer: StateLayer
  elevation: Elevation
  motion: Motion
  topAppBar?: TopAppBarTokens
}

/** Material Design 3 color roles. All values are CSS color strings (hex, rgb, etc.). */
export type Colors = {
  primary: string
  onPrimary: string
  primaryContainer: string
  onPrimaryContainer: string
  primaryFixed: string
  onPrimaryFixed: string
  primaryFixedDim: string
  onPrimaryFixedVariant: string
  secondary: string
  onSecondary: string
  secondaryContainer: string
  onSecondaryContainer: string
  secondaryFixed: string
  onSecondaryFixed: string
  secondaryFixedDim: string
  onSecondaryFixedVariant: string
  tertiary: string
  onTertiary: string
  tertiaryContainer: string
  onTertiaryContainer: string
  tertiaryFixed: string
  onTertiaryFixed: string
  tertiaryFixedDim: string
  onTertiaryFixedVariant: string
  error: string
  onError: string
  errorContainer: string
  onErrorContainer: string
  background: string
  onBackground: string
  surface: string
  surfaceDim: string
  surfaceBright: string
  surfaceContainerLowest: string
  surfaceContainerLow: string
  surfaceContainer: string
  surfaceContainerHigh: string
  surfaceContainerHighest: string
  onSurface: string
  surfaceVariant: string
  onSurfaceVariant: string
  outline: string
  outlineVariant: string
  surfaceTint: string
  shadow: string
  scrim: string
  inverseSurface: string
  inverseOnSurface: string
  inversePrimary: string
}

/**
 * Material Design 3 type scale with 15 roles across 5 categories (display,
 * headline, title, body, label), plus the 15 MD3 Expressive emphasized
 * variants. Emphasized styles keep the base size/line-height and step the
 * weight up (regular→medium, medium→bold); a few also adjust tracking. The
 * spec additionally varies width/grade on variable fonts, which React Native
 * cannot express — weight (+tracking) is the documented approximation.
 */
export type Typography = {
  displayLarge: TypographyToken
  displayMedium: TypographyToken
  displaySmall: TypographyToken
  headlineLarge: TypographyToken
  headlineMedium: TypographyToken
  headlineSmall: TypographyToken
  titleLarge: TypographyToken
  titleMedium: TypographyToken
  titleSmall: TypographyToken
  bodyLarge: TypographyToken
  bodyMedium: TypographyToken
  bodySmall: TypographyToken
  labelLarge: TypographyToken
  labelMedium: TypographyToken
  labelSmall: TypographyToken
  displayLargeEmphasized: TypographyToken
  displayMediumEmphasized: TypographyToken
  displaySmallEmphasized: TypographyToken
  headlineLargeEmphasized: TypographyToken
  headlineMediumEmphasized: TypographyToken
  headlineSmallEmphasized: TypographyToken
  titleLargeEmphasized: TypographyToken
  titleMediumEmphasized: TypographyToken
  titleSmallEmphasized: TypographyToken
  bodyLargeEmphasized: TypographyToken
  bodyMediumEmphasized: TypographyToken
  bodySmallEmphasized: TypographyToken
  labelLargeEmphasized: TypographyToken
  labelMediumEmphasized: TypographyToken
  labelSmallEmphasized: TypographyToken
}

/** Corner radius tokens from none (0) to full (999 for pill shapes). */
export interface Shape {
  /** Global multiplier for corner radii. `0` = sharp, `1` = default MD3, `2` = double rounding. Does not affect `cornerNone` or `cornerFull`. */
  roundness: number
  cornerNone: number
  cornerExtraSmall: number
  cornerSmall: number
  cornerMedium: number
  cornerLarge: number
  cornerExtraLarge: number
  cornerFull: number
}

/** Spacing scale in density-independent pixels (dp). Use as `theme.spacing.md` or with layout components. */
export interface Spacing {
  xs: number
  sm: number
  md: number
  lg: number
  xl: number
}

/**
 * Layout tokens of the MD3 top app bar, in dp. `AppBar` follows the Compose
 * `TopAppBarLayout` geometry: each side slot and the title carry
 * `horizontalPadding`. So the title starts at
 * `max(titleStartInset, horizontalPadding + leading width) + horizontalPadding`
 * from the start edge (16 with no leading content, 56 after a 48dp navigation
 * icon), and the last action ends `horizontalPadding` (4) from the end edge.
 * No pair of values puts the title and the actions on one wider gutter. Pad
 * the bar with `style` for that (AppBar docs, "Align with a Page Gutter").
 */
export interface TopAppBarTokens {
  /** Padding at each end of the top row, and on each side of the title. Default 4. */
  horizontalPadding: number
  /**
   * Smallest start position of the title's own padding, used when the
   * leading slot is narrower. With `horizontalPadding`, also the start inset
   * of the title row of a `medium` or `large` bar. Default 12.
   */
  titleStartInset: number
  /** Height of a `small` or `center-aligned` bar, and of a collapsed `medium` or `large` bar. Default 64. */
  smallContainerHeight: number
  /** Height of a `medium` bar with no subtitle. A subtitle adds 24. Default 112. */
  mediumContainerHeight: number
  /** Height of a `large` bar with no subtitle. A subtitle adds 32. Default 152. */
  largeContainerHeight: number
  /** Height of the row that holds the navigation icon and the actions. Default 64. */
  topRowHeight: number
  /** Smallest height of the leading and trailing slots. Default 48. */
  sideSlotMinHeight: number
  /**
   * Width of the frame around the navigation icon, and the smallest width of
   * custom slot content, so a 40dp `IconButton` takes the 48dp footprint of
   * an MD3 icon button. Default 48.
   */
  iconFrameSize: number
  /** Space under the title of a `medium` bar. Default 24. */
  mediumTitleBottomPadding: number
  /** Space under the title of a `large` bar. Default 28. */
  largeTitleBottomPadding: number
}

/** Opacity values for interactive state feedback (press, hover, focus, drag, disabled). */
export interface StateLayer {
  pressedOpacity: number
  focusedOpacity: number
  hoveredOpacity: number
  draggedOpacity: number
  /** Opacity applied to content (text, icons) in disabled components. MD3: 38% onSurface. */
  disabledOpacity: number
  /** Opacity applied to container fills of disabled components. MD3: 12% onSurface. */
  disabledContainerOpacity: number
}

/** Shadow/elevation levels (0–5) for surface hierarchy. */
export interface Elevation {
  level0: ElevationLevel
  level1: ElevationLevel
  level2: ElevationLevel
  level3: ElevationLevel
  level4: ElevationLevel
  level5: ElevationLevel
}

export interface ElevationLevel {
  shadowColor: string
  shadowOffset: ShadowOffset
  shadowOpacity: number
  shadowRadius: number
  elevation: number
}

export interface ShadowOffset {
  width: number
  height: number
}

/**
 * Physics config for spring-driven transitions. Uses the react-spring
 * vocabulary (`tension`/`friction`/`mass`) — the same surface
 * `@rootnative/inertia` springs accept, mapped 1:1 onto Reanimated's
 * `stiffness`/`damping`/`mass`.
 */
export interface MotionSpring {
  tension: number
  friction: number
  mass: number
}

/** Duration (in ms) and easing tokens for animations following MD3 motion guidelines. */
export interface Motion {
  durationShort1: number
  durationShort2: number
  durationShort3: number
  durationShort4: number
  durationMedium1: number
  durationMedium2: number
  durationMedium3: number
  durationMedium4: number
  durationLong1: number
  durationLong2: number
  durationLong3: number
  durationLong4: number
  durationExtraLong1: number
  durationExtraLong2: number
  durationExtraLong3: number
  durationExtraLong4: number
  easingLinear: string
  easingStandard: string
  easingStandardAccelerate: string
  easingStandardDecelerate: string
  easingEmphasized: string
  easingEmphasizedAccelerate: string
  easingEmphasizedDecelerate: string
  /**
   * Spring for fast spatial transitions — small-element position/size/corner
   * morphs that track user input snappily (Switch thumb, Slider press-grow,
   * press shape-morphs). Pronounced overshoot (damping ratio 0.6). Named
   * after the MD3 Expressive motion-physics token scheme
   * (fast/default/slow × spatial/effects).
   */
  springFastSpatial: MotionSpring
  /**
   * Spring for default spatial transitions — standard-size element morphs
   * with a softer, bouncier settle (Checkbox and Radio marks). Damping
   * ratio 0.8.
   */
  springDefaultSpatial: MotionSpring
  /**
   * Spring for slow spatial transitions — large-element position/size/corner
   * morphs (full-screen or container-scale movement). Damping ratio 0.8 at
   * low stiffness.
   */
  springSlowSpatial: MotionSpring
  /**
   * Spring for fast effects transitions — small-element color/opacity
   * feedback (state layers). Critically damped (damping ratio 1.0) — effects
   * springs never overshoot.
   */
  springFastEffects: MotionSpring
  /**
   * Spring for default effects transitions — standard color/opacity changes.
   * Critically damped.
   */
  springDefaultEffects: MotionSpring
  /**
   * Spring for slow effects transitions — large-surface color/opacity
   * changes. Critically damped.
   */
  springSlowEffects: MotionSpring
}

export const defaultTopAppBarTokens: TopAppBarTokens = {
  horizontalPadding: 4,
  titleStartInset: 12,
  smallContainerHeight: 64,
  mediumContainerHeight: 112,
  largeContainerHeight: 152,
  topRowHeight: 64,
  sideSlotMinHeight: 48,
  iconFrameSize: 48,
  mediumTitleBottomPadding: 24,
  largeTitleBottomPadding: 28,
}

/** MD3 default corner radius values (roundness = 1). */
const BASE_SHAPE: Omit<Shape, 'roundness'> = {
  cornerNone: 0,
  cornerExtraSmall: 4,
  cornerSmall: 8,
  cornerMedium: 12,
  cornerLarge: 16,
  cornerExtraLarge: 28,
  cornerFull: 999,
}

/**
 * Scales the intermediate corner radius tokens by a `roundness` multiplier.
 * `cornerNone` always stays `0` and `cornerFull` always stays `999`.
 *
 * @param roundness - Multiplier: `0` = sharp corners, `1` = default MD3, `2` = double rounding.
 * @returns A complete `Shape` object with scaled corner values.
 *
 * @example
 * applyRoundness(0)   // all corners 0 except cornerFull (999)
 * applyRoundness(1)   // default MD3 values
 * applyRoundness(1.5) // 50% rounder than MD3
 */
export function applyRoundness(roundness: number): Shape {
  return {
    roundness,
    cornerNone: BASE_SHAPE.cornerNone,
    cornerExtraSmall: Math.round(BASE_SHAPE.cornerExtraSmall * roundness),
    cornerSmall: Math.round(BASE_SHAPE.cornerSmall * roundness),
    cornerMedium: Math.round(BASE_SHAPE.cornerMedium * roundness),
    cornerLarge: Math.round(BASE_SHAPE.cornerLarge * roundness),
    cornerExtraLarge: Math.round(BASE_SHAPE.cornerExtraLarge * roundness),
    cornerFull: BASE_SHAPE.cornerFull,
  }
}

const webFontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'

// No top-level import of `react-native` here: plain Node must be able to load
// the themes too (scripts, CI, design-token pipelines), and it can't load
// react-native's Flow source. The environment sniff below replaces
// `Platform.select`, and no branch changes what renders: Android registers
// neither 'Roboto' nor 'System' as a family name, so both resolve through the
// unknown-family fallback to the same default typeface, and 'System' is the
// intended iOS value. The only value that must land exactly is the web font
// stack — including during static-export SSR, where no `document` exists and
// `process.env.EXPO_OS` is the signal.
declare const require: ((id: string) => unknown) | undefined

declare const process: { env?: { EXPO_OS?: string } } | undefined

function resolveDefaultFontFamily(): string {
  // Expo inlines EXPO_OS at build time; it is the only signal that survives
  // static-export SSR, where the web stack must win with no DOM present.
  if (typeof process !== 'undefined' && process.env?.EXPO_OS) {
    return process.env.EXPO_OS === 'web' ? webFontFamily : 'System'
  }
  try {
    // CJS environments (Jest, Node require chains) still get the real
    // Platform. Plain Node ESM has no `require` in scope and skips this.
    if (typeof require === 'function') {
      const { Platform } = require('react-native') as {
        Platform: {
          select: (spec: Record<string, string>) => string | undefined
        }
      }
      const selected = Platform.select({
        android: 'Roboto',
        ios: 'System',
        web: webFontFamily,
        default: 'System',
      })
      if (selected) return selected
    }
  } catch {
    // react-native is absent or cannot parse here — fall through.
  }
  if (typeof navigator !== 'undefined' && navigator.product === 'ReactNative') {
    return 'System'
  }
  // Web, static-export SSR, and plain Node all land here. The web stack is
  // the value that must be exact on web (SSR included, where no `document`
  // exists); in a Node script the string is inert data.
  return webFontFamily
}

const defaultFontFamily = resolveDefaultFontFamily()

const defaultTypography: Typography = {
  displayLarge: {
    fontFamily: defaultFontFamily,
    fontSize: 57,
    fontWeight: '400',
    lineHeight: 64,
    letterSpacing: -0.25,
  },
  displayMedium: {
    fontFamily: defaultFontFamily,
    fontSize: 45,
    fontWeight: '400',
    lineHeight: 52,
    letterSpacing: 0,
  },
  displaySmall: {
    fontFamily: defaultFontFamily,
    fontSize: 36,
    fontWeight: '400',
    lineHeight: 44,
    letterSpacing: 0,
  },
  headlineLarge: {
    fontFamily: defaultFontFamily,
    fontSize: 32,
    fontWeight: '400',
    lineHeight: 40,
    letterSpacing: 0,
  },
  headlineMedium: {
    fontFamily: defaultFontFamily,
    fontSize: 28,
    fontWeight: '400',
    lineHeight: 36,
    letterSpacing: 0,
  },
  headlineSmall: {
    fontFamily: defaultFontFamily,
    fontSize: 24,
    fontWeight: '400',
    lineHeight: 32,
    letterSpacing: 0,
  },
  titleLarge: {
    fontFamily: defaultFontFamily,
    fontSize: 22,
    fontWeight: '400',
    lineHeight: 28,
    letterSpacing: 0,
  },
  titleMedium: {
    fontFamily: defaultFontFamily,
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 24,
    letterSpacing: 0.15,
  },
  titleSmall: {
    fontFamily: defaultFontFamily,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  bodyLarge: {
    fontFamily: defaultFontFamily,
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
    letterSpacing: 0.5,
  },
  bodyMedium: {
    fontFamily: defaultFontFamily,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
    letterSpacing: 0.25,
  },
  bodySmall: {
    fontFamily: defaultFontFamily,
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
    letterSpacing: 0.4,
  },
  labelLarge: {
    fontFamily: defaultFontFamily,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  labelMedium: {
    fontFamily: defaultFontFamily,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
    letterSpacing: 0.5,
  },
  labelSmall: {
    fontFamily: defaultFontFamily,
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 16,
    letterSpacing: 0.5,
  },
  // MD3 Expressive emphasized styles — androidx TypeScaleTokens.kt v0_103.
  // Same size/line-height as the base style, weight one step heavier
  // (400→500, 500→700); displayLarge/titleMedium/bodyLarge/bodyMedium also
  // adjust tracking per the Compose tokens.
  displayLargeEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 57,
    fontWeight: '500',
    lineHeight: 64,
    letterSpacing: 0,
  },
  displayMediumEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 45,
    fontWeight: '500',
    lineHeight: 52,
    letterSpacing: 0,
  },
  displaySmallEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 36,
    fontWeight: '500',
    lineHeight: 44,
    letterSpacing: 0,
  },
  headlineLargeEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 32,
    fontWeight: '500',
    lineHeight: 40,
    letterSpacing: 0,
  },
  headlineMediumEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 28,
    fontWeight: '500',
    lineHeight: 36,
    letterSpacing: 0,
  },
  headlineSmallEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 24,
    fontWeight: '500',
    lineHeight: 32,
    letterSpacing: 0,
  },
  titleLargeEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 22,
    fontWeight: '500',
    lineHeight: 28,
    letterSpacing: 0,
  },
  titleMediumEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 24,
    letterSpacing: 0.15,
  },
  titleSmallEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  bodyLargeEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 24,
    letterSpacing: 0.15,
  },
  bodyMediumEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    letterSpacing: 0.25,
  },
  bodySmallEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
    letterSpacing: 0.4,
  },
  labelLargeEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  labelMediumEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
    letterSpacing: 0.5,
  },
  labelSmallEmphasized: {
    fontFamily: defaultFontFamily,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 16,
    letterSpacing: 0.5,
  },
}

export const lightTheme: MaterialTheme = {
  colors: {
    primary: '#6750A4',
    onPrimary: '#FFFFFF',
    primaryContainer: '#EADDFF',
    onPrimaryContainer: '#4F378B',
    primaryFixed: '#EADDFF',
    onPrimaryFixed: '#21005D',
    primaryFixedDim: '#D0BCFF',
    onPrimaryFixedVariant: '#4F378B',
    secondary: '#625B71',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#E8DEF8',
    onSecondaryContainer: '#4A4458',
    secondaryFixed: '#E8DEF8',
    onSecondaryFixed: '#1D192B',
    secondaryFixedDim: '#CCC2DC',
    onSecondaryFixedVariant: '#4A4458',
    tertiary: '#7D5260',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#FFD8E4',
    onTertiaryContainer: '#633B48',
    tertiaryFixed: '#FFD8E4',
    onTertiaryFixed: '#31111D',
    tertiaryFixedDim: '#EFB8C8',
    onTertiaryFixedVariant: '#633B48',
    error: '#B3261E',
    onError: '#FFFFFF',
    errorContainer: '#F9DEDC',
    onErrorContainer: '#852221',
    background: '#FEF7FF',
    onBackground: '#1D1B20',
    surface: '#FEF7FF',
    surfaceDim: '#DED8E1',
    surfaceBright: '#FEF7FF',
    surfaceContainerLowest: '#FFFFFF',
    surfaceContainerLow: '#F7F2FA',
    surfaceContainer: '#F3EDF7',
    surfaceContainerHigh: '#ECE6F0',
    surfaceContainerHighest: '#E6E0E9',
    onSurface: '#1D1B20',
    surfaceVariant: '#E7E0EC',
    onSurfaceVariant: '#49454F',
    outline: '#79747E',
    outlineVariant: '#CAC4D0',
    surfaceTint: '#6750A4',
    shadow: '#000000',
    scrim: '#000000',
    inverseSurface: '#322F35',
    inverseOnSurface: '#F5EFF7',
    inversePrimary: '#D0BCFF',
  },
  typography: defaultTypography,
  shape: {
    roundness: 1,
    cornerNone: 0,
    cornerExtraSmall: 4,
    cornerSmall: 8,
    cornerMedium: 12,
    cornerLarge: 16,
    cornerExtraLarge: 28,
    cornerFull: 999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  topAppBar: defaultTopAppBarTokens,
  stateLayer: {
    pressedOpacity: 0.1,
    focusedOpacity: 0.1,
    hoveredOpacity: 0.08,
    draggedOpacity: 0.16,
    disabledOpacity: 0.38,
    disabledContainerOpacity: 0.12,
  },
  elevation: {
    level0: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 0,
      },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
    level1: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 1,
      },
      shadowOpacity: 0.16,
      shadowRadius: 2,
      elevation: 1,
    },
    level2: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 3,
    },
    level3: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.24,
      shadowRadius: 8,
      elevation: 6,
    },
    level4: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 6,
      },
      shadowOpacity: 0.26,
      shadowRadius: 10,
      elevation: 8,
    },
    level5: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 8,
      },
      shadowOpacity: 0.28,
      shadowRadius: 12,
      elevation: 12,
    },
  },
  motion: {
    durationShort1: 50,
    durationShort2: 100,
    durationShort3: 150,
    durationShort4: 200,
    durationMedium1: 250,
    durationMedium2: 300,
    durationMedium3: 350,
    durationMedium4: 400,
    durationLong1: 450,
    durationLong2: 500,
    durationLong3: 550,
    durationLong4: 600,
    durationExtraLong1: 700,
    durationExtraLong2: 800,
    durationExtraLong3: 900,
    durationExtraLong4: 1000,
    easingLinear: 'cubic-bezier(0, 0, 1, 1)',
    easingStandard: 'cubic-bezier(0.2, 0, 0, 1)',
    easingStandardAccelerate: 'cubic-bezier(0.3, 0, 1, 1)',
    easingStandardDecelerate: 'cubic-bezier(0, 0, 0, 1)',
    easingEmphasized: 'cubic-bezier(0.2, 0, 0, 1)',
    easingEmphasizedAccelerate: 'cubic-bezier(0.3, 0, 0.8, 0.15)',
    easingEmphasizedDecelerate: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
    // MD3 Expressive scheme, androidx ExpressiveMotionTokens.kt v0_14_0.
    // tension = Compose stiffness; friction = dampingRatio * 2 * sqrt(tension).
    springFastSpatial: { tension: 800, friction: 33.94, mass: 1 },
    springDefaultSpatial: { tension: 380, friction: 31.19, mass: 1 },
    springSlowSpatial: { tension: 200, friction: 22.63, mass: 1 },
    springFastEffects: { tension: 3800, friction: 123.29, mass: 1 },
    springDefaultEffects: { tension: 1600, friction: 80, mass: 1 },
    springSlowEffects: { tension: 800, friction: 56.57, mass: 1 },
  },
}

export const darkTheme: MaterialTheme = {
  colors: {
    primary: '#D0BCFF',
    onPrimary: '#381E72',
    primaryContainer: '#4F378B',
    onPrimaryContainer: '#EADDFF',
    primaryFixed: '#EADDFF',
    onPrimaryFixed: '#21005D',
    primaryFixedDim: '#D0BCFF',
    onPrimaryFixedVariant: '#4F378B',
    secondary: '#CCC2DC',
    onSecondary: '#332D41',
    secondaryContainer: '#4A4458',
    onSecondaryContainer: '#E8DEF8',
    secondaryFixed: '#E8DEF8',
    onSecondaryFixed: '#1D192B',
    secondaryFixedDim: '#CCC2DC',
    onSecondaryFixedVariant: '#4A4458',
    tertiary: '#EFB8C8',
    onTertiary: '#492532',
    tertiaryContainer: '#633B48',
    onTertiaryContainer: '#FFD8E4',
    tertiaryFixed: '#FFD8E4',
    onTertiaryFixed: '#31111D',
    tertiaryFixedDim: '#EFB8C8',
    onTertiaryFixedVariant: '#633B48',
    error: '#F2B8B5',
    onError: '#601410',
    errorContainer: '#8C1D18',
    onErrorContainer: '#F9DEDC',
    background: '#141218',
    onBackground: '#E6E0E9',
    surface: '#141218',
    surfaceDim: '#141218',
    surfaceBright: '#3B383E',
    surfaceContainerLowest: '#0F0D13',
    surfaceContainerLow: '#1D1B20',
    surfaceContainer: '#211F26',
    surfaceContainerHigh: '#2B2930',
    surfaceContainerHighest: '#36343B',
    onSurface: '#E6E0E9',
    surfaceVariant: '#49454F',
    onSurfaceVariant: '#CAC4D0',
    outline: '#938F99',
    outlineVariant: '#49454F',
    surfaceTint: '#D0BCFF',
    shadow: '#000000',
    scrim: '#000000',
    inverseSurface: '#E6E0E9',
    inverseOnSurface: '#322F35',
    inversePrimary: '#6750A4',
  },
  typography: defaultTypography,
  shape: {
    roundness: 1,
    cornerNone: 0,
    cornerExtraSmall: 4,
    cornerSmall: 8,
    cornerMedium: 12,
    cornerLarge: 16,
    cornerExtraLarge: 28,
    cornerFull: 999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  topAppBar: defaultTopAppBarTokens,
  stateLayer: {
    pressedOpacity: 0.1,
    focusedOpacity: 0.1,
    hoveredOpacity: 0.08,
    draggedOpacity: 0.16,
    disabledOpacity: 0.38,
    disabledContainerOpacity: 0.12,
  },
  elevation: {
    level0: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 0,
      },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
    level1: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 1,
      },
      shadowOpacity: 0.16,
      shadowRadius: 2,
      elevation: 1,
    },
    level2: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 3,
    },
    level3: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.24,
      shadowRadius: 8,
      elevation: 6,
    },
    level4: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 6,
      },
      shadowOpacity: 0.26,
      shadowRadius: 10,
      elevation: 8,
    },
    level5: {
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 8,
      },
      shadowOpacity: 0.28,
      shadowRadius: 12,
      elevation: 12,
    },
  },
  motion: {
    durationShort1: 50,
    durationShort2: 100,
    durationShort3: 150,
    durationShort4: 200,
    durationMedium1: 250,
    durationMedium2: 300,
    durationMedium3: 350,
    durationMedium4: 400,
    durationLong1: 450,
    durationLong2: 500,
    durationLong3: 550,
    durationLong4: 600,
    durationExtraLong1: 700,
    durationExtraLong2: 800,
    durationExtraLong3: 900,
    durationExtraLong4: 1000,
    easingLinear: 'cubic-bezier(0, 0, 1, 1)',
    easingStandard: 'cubic-bezier(0.2, 0, 0, 1)',
    easingStandardAccelerate: 'cubic-bezier(0.3, 0, 1, 1)',
    easingStandardDecelerate: 'cubic-bezier(0, 0, 0, 1)',
    easingEmphasized: 'cubic-bezier(0.2, 0, 0, 1)',
    easingEmphasizedAccelerate: 'cubic-bezier(0.3, 0, 0.8, 0.15)',
    easingEmphasizedDecelerate: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
    // MD3 Expressive scheme, androidx ExpressiveMotionTokens.kt v0_14_0.
    // tension = Compose stiffness; friction = dampingRatio * 2 * sqrt(tension).
    springFastSpatial: { tension: 800, friction: 33.94, mass: 1 },
    springDefaultSpatial: { tension: 380, friction: 31.19, mass: 1 },
    springSlowSpatial: { tension: 200, friction: 22.63, mass: 1 },
    springFastEffects: { tension: 3800, friction: 123.29, mass: 1 },
    springDefaultEffects: { tension: 1600, friction: 80, mass: 1 },
    springSlowEffects: { tension: 800, friction: 56.57, mass: 1 },
  },
}
