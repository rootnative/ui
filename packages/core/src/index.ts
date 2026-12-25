// Explicit re-exports, not `export *`. The wildcard form meant anything added
// to a sub-barrel became public API by accident; from 1.0 the public surface is
// chosen here, in one place, and widening it is a deliberate edit.
export type {
  BaseTheme,
  Colors,
  Elevation,
  ElevationLevel,
  FontWeight,
  MaterialTheme,
  Motion,
  MotionSpring,
  ShadowOffset,
  Shape,
  Spacing,
  StateLayer,
  TopAppBarTokens,
  Typography,
  TypographyToken,
} from './theme'
export {
  applyRoundness,
  darkTheme,
  defaultTopAppBarTokens,
  defineTheme,
  lightTheme,
  motionTransitions,
} from './theme'

export {
  THEME_MODE_STORAGE_KEY,
  ThemeProvider,
  ThemeScopeProvider,
  useIconResolver,
  useTheme,
  useThemeMode,
  useThemeScheme,
  useThemeScope,
} from './provider'
export type {
  ColorScheme,
  IconRenderProps,
  IconResolver,
  IconSource,
  ThemeMode,
  ThemeModeContextValue,
  ThemeModeStorage,
  ThemePair,
  ThemeProviderProps,
  ThemeScope,
  ThemeScopeProviderProps,
} from './provider'

export {
  breakpoints,
  useBreakpoint,
  useBreakpointValue,
  useWindowDimensions,
} from './responsive'
export type { Breakpoint, BreakpointValues } from './responsive'

// In the root entry too, not only in `./portal`: a bundler that shares this
// package by its name, as Expo Snack does, packs a private copy of core for a
// subpath. The contexts in that copy never meet the ones of the app.
export {
  DEFAULT_PORTAL_HOST,
  Portal,
  PORTAL_LAYERS,
  PortalContext,
  PortalHost,
} from './portal'
export type { PortalHostProps, PortalLayerName, PortalProps } from './portal'
