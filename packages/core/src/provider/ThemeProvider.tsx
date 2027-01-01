import { MotionConfig, useMotionConfig } from '@rootnative/inertia'
import type { TransitionConfig } from '@rootnative/inertia'
import * as React from 'react'
import { useColorScheme } from 'react-native'
import { useIsHydrating } from '../internal/useIsHydrating'
import { useMarkThemeReady } from '../internal/useMarkThemeReady'
import {
  defaultTransitions,
  springsOf,
  transitionsOf,
} from '../theme/motionAdapter'
import type { BaseTheme } from '../theme/types'
import { defaultTheme } from './defaultTheme'
import { IconResolverContext } from './IconResolverContext'
import type { IconResolver } from './IconResolverContext'
import { missingPairTheme, warnUndefinedTheme } from './missingTheme'
import { THEME_MODE_STORAGE_KEY } from './storageKey'
import { ThemeContext } from './ThemeContext'
import { ThemeModeContext } from './ThemeModeContext'
import type {
  ColorScheme,
  ThemeMode,
  ThemeModeContextValue,
  ThemeModeStorage,
} from './ThemeModeContext'
import { ThemeSchemeContext } from './ThemeSchemeContext'

// Registered so the names autocomplete (and typos are compile errors)
// anywhere inertia accepts a `TransitionName` — the `transition` prop,
// `useAnimation`, `useGestureLayer`, etc. It must stay in a module that the
// root entry exports from: the type bundler drops it from any other one.
declare module '@rootnative/inertia' {
  interface RegisteredTransitions {
    'state-hover': TransitionConfig
    'state-press': TransitionConfig
    'state-focus': TransitionConfig
    'spring-fast-spatial': TransitionConfig
    'spring-default-spatial': TransitionConfig
    'spring-slow-spatial': TransitionConfig
    'spring-fast-effects': TransitionConfig
    'spring-default-effects': TransitionConfig
    'spring-slow-effects': TransitionConfig
  }
}

/**
 * A light/dark pair. Matches what `createMaterialTheme()` returns, so its
 * result can be renamed straight into the prop:
 * `const { lightTheme: light, darkTheme: dark } = createMaterialTheme(seed)`.
 */
export interface ThemePair {
  light: BaseTheme
  dark: BaseTheme
}

function isThemePair(theme: BaseTheme | ThemePair): theme is ThemePair {
  // A BaseTheme always carries `colors`; a pair never does. Cheaper and more
  // robust than checking for both keys, since a pair member could be a custom
  // theme with extra keys of its own.
  return !('colors' in theme)
}

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark'
}

export interface ThemeProviderProps {
  /**
   * Theme object to provide to all child components via context.
   * Accepts any theme extending `BaseTheme`: Material Design 3, or a theme
   * with your own roles for your own components.
   *
   * Pass a `{ light, dark }` pair to enable light/dark switching: the provider
   * then resolves which one to use from `mode` plus the OS setting, and
   * `useThemeMode()` becomes available to descendants.
   *
   * With no theme, each library component uses the default theme of its own
   * design system, and `useTheme()` returns a theme with no tokens. So pass a
   * theme when your own code reads one.
   */
  theme?: BaseTheme | ThemePair
  /**
   * Which theme of the pair to use. `'system'` follows the OS and keeps
   * following it; `'light'` / `'dark'` pin it. Ignored when `theme` is a
   * single theme.
   *
   * Leave uncontrolled (the default) and drive it with `setMode()` from
   * `useThemeMode()`. Pass it to control the mode from your own state — the
   * provider then never changes it on its own, so pair it with `onModeChange`.
   *
   * On a static web export, `'system'` renders light on the server and while
   * the client hydrates, then switches to the OS scheme on the render after
   * hydration. The server cannot know the scheme, so a dark-scheme reader sees
   * the light theme until hydration ends. `schemeGuardCss` from
   * `@rootnative/core/static-export` hides that light paint.
   *
   * A nested provider with a pair, under a parent provider with a pair,
   * follows the mode of the parent when it gets none of `mode`, `defaultMode`
   * and `storage`. Its `setMode()` then sets the mode of the parent.
   *
   * @default 'system'
   */
  mode?: ThemeMode
  /**
   * Initial mode for the uncontrolled case. A persisted value from `storage`
   * wins over this once it loads. On a nested provider, setting it gives the
   * provider a mode of its own.
   *
   * @default 'system'
   */
  defaultMode?: ThemeMode
  /** Called whenever `setMode()` runs, controlled or not. */
  onModeChange?: (mode: ThemeMode) => void
  /**
   * Persists the mode across launches. Any object with `getItem`/`setItem` —
   * AsyncStorage, MMKV, `localStorage`. `@rootnative/core` takes no storage
   * dependency of its own, so nothing is persisted unless you pass this.
   *
   * Ignored when `mode` is controlled: your own state is then the source of
   * truth and persisting behind it would fight it.
   *
   * On a nested provider, setting it gives the provider a mode of its own.
   * Every provider uses the same storage key, so a nested provider with
   * `storage` overwrites the mode that the root provider stored.
   *
   * @example
   * import AsyncStorage from '@react-native-async-storage/async-storage'
   *
   * <ThemeProvider theme={{ light, dark }} storage={AsyncStorage}>
   */
  storage?: ThemeModeStorage
  /**
   * Resolves string icon names (e.g. `leadingIcon="check"`) to icon nodes.
   * Set this once at the app root to use SF Symbols, Lucide, custom SVGs,
   * etc. `mdiResolver` from `@rootnative/material3/mdi` gives MaterialDesignIcons.
   *
   * A nested provider without it uses the resolver of its parent.
   *
   * @example
   * import { Check, ArrowRight } from 'lucide-react-native'
   *
   * const icons = { check: Check, 'arrow-right': ArrowRight }
   *
   * <ThemeProvider iconResolver={(name, { size, color }) => {
   *   const Icon = icons[name]
   *   return Icon ? <Icon size={size} color={color} /> : null
   * }}>
   *   <App />
   * </ThemeProvider>
   */
  iconResolver?: IconResolver
  /** Tree of components that will have access to the theme via `useTheme()`. */
  children: React.ReactNode
}

/**
 * Provides a theme to all child components via context.
 * Works with any design system — Material Design 3 or custom themes.
 *
 * @example
 * // Material Design 3
 * import { ThemeProvider } from '@rootnative/core'
 * import { lightTheme } from '@rootnative/material3/theme'
 *
 * <ThemeProvider theme={lightTheme}>
 *   <App />
 * </ThemeProvider>
 *
 * @example
 * // Light/dark, following the OS
 * import { ThemeProvider } from '@rootnative/core'
 * import { darkTheme, lightTheme } from '@rootnative/material3/theme'
 *
 * <ThemeProvider theme={{ light: lightTheme, dark: darkTheme }}>
 *   <App />
 * </ThemeProvider>
 *
 * @example
 * // Custom or Apple theme
 * import { ThemeProvider } from '@rootnative/core'
 *
 * <ThemeProvider theme={myTheme}>
 *   <App />
 * </ThemeProvider>
 *
 * @example
 * // A nested pair for one screen. It follows the mode and the icon resolver
 * // of the root provider.
 * const { lightTheme: light, darkTheme: dark } = createMaterialTheme(seed)
 *
 * <ThemeProvider theme={{ light, dark }}>
 *   <Screen />
 * </ThemeProvider>
 */
export function ThemeProvider(props: ThemeProviderProps) {
  const {
    theme,
    mode: controlledMode,
    defaultMode,
    onModeChange,
    storage,
    iconResolver,
    children,
  } = props
  if (theme === undefined && 'theme' in props) warnUndefinedTheme()
  const pair = theme && isThemePair(theme) ? theme : null
  const parentModeValue = React.useContext(ThemeModeContext)
  const parentIconResolver = React.useContext(IconResolverContext)
  const inheritedMode =
    pair &&
    controlledMode === undefined &&
    defaultMode === undefined &&
    storage === undefined
      ? parentModeValue
      : null
  // The server of a static export has no `matchMedia`, so react-native-web
  // reports 'light' there. The `react-native` hook reports the real scheme on
  // the client's hydration render, and React 19 then keeps the server's light
  // styles with no error. So report the server's value until hydration ends.
  const measuredScheme = useColorScheme()
  const isHydrating = useIsHydrating()
  const systemScheme = isHydrating ? 'light' : measuredScheme

  const [uncontrolledMode, setUncontrolledMode] = React.useState<ThemeMode>(
    defaultMode ?? 'system',
  )
  const isControlled = controlledMode !== undefined
  const ownMode = isControlled ? controlledMode : uncontrolledMode

  // Nothing to wait for when the mode is controlled or unpersisted.
  const [isReady, setIsReady] = React.useState(
    () => !storage || isControlled || !pair,
  )

  // Read the persisted mode once on mount. Deliberately not re-run when
  // `storage` changes identity: an inline object literal would otherwise
  // re-read every render and stomp the user's choice back to the stored one.
  const storageRef = React.useRef(storage)
  // Written after commit, not during render. This effect is declared before
  // the loader below, and effects run in declaration order, so the loader
  // still sees the current `storage` on the mount pass.
  React.useEffect(() => {
    storageRef.current = storage
  })
  const shouldLoad = Boolean(storage) && !isControlled && Boolean(pair)

  React.useEffect(() => {
    if (!shouldLoad) {
      // Terminal: with no storage to read there is nothing to wait for, so the
      // gate opens immediately. `isReady` never feeds back into this effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsReady(true)
      return
    }

    let cancelled = false

    const load = async () => {
      try {
        const stored = await storageRef.current?.getItem(THEME_MODE_STORAGE_KEY)

        if (!cancelled && isThemeMode(stored)) {
          setUncontrolledMode(stored)
        }
      } catch {
        // A failed read is not worth crashing an app over — fall back to
        // `defaultMode`, which is already in state.
      } finally {
        if (!cancelled) {
          setIsReady(true)
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [shouldLoad])

  // An app often writes `onModeChange` inline. Read it from a ref, so a new
  // function doesn't give each reader of the mode a new `setMode`. An
  // insertion effect, because it runs before every layout effect: a child that
  // calls `setMode` in one still reaches the callback of the same render.
  const onModeChangeRef = React.useRef(onModeChange)
  React.useInsertionEffect(() => {
    onModeChangeRef.current = onModeChange
  })

  const setParentMode = inheritedMode?.setMode
  const setMode = React.useCallback(
    (nextMode: ThemeMode) => {
      if (setParentMode) {
        setParentMode(nextMode)
        onModeChangeRef.current?.(nextMode)
        return
      }

      if (!isControlled) {
        setUncontrolledMode(nextMode)
      }

      onModeChangeRef.current?.(nextMode)

      if (!isControlled) {
        try {
          const result = storageRef.current?.setItem(
            THEME_MODE_STORAGE_KEY,
            nextMode,
          )
          // Swallow a rejected promise too; a sync throw is caught above.
          void Promise.resolve(result).catch(() => {})
        } catch {
          // Persisting is best-effort; the in-memory mode already changed.
        }
      }
    },
    [setParentMode, isControlled],
  )

  const ownScheme: ColorScheme =
    ownMode === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : ownMode
  const mode = inheritedMode ? inheritedMode.mode : ownMode
  const scheme = inheritedMode ? inheritedMode.scheme : ownScheme
  const ready = inheritedMode ? inheritedMode.isReady : isReady
  useMarkThemeReady(!isHydrating && ready)

  const resolvedTheme = pair
    ? scheme === 'dark'
      ? pair.dark
      : pair.light
    : ((theme as BaseTheme | undefined) ?? defaultTheme)
  if (!resolvedTheme) throw missingPairTheme(scheme)

  // Not `pair` itself: an inline `{ light, dark }` is a new object each time.
  const hasPair = pair !== null
  const modeValue = React.useMemo<ThemeModeContextValue | null>(
    () => (hasPair ? { mode, scheme, setMode, isReady: ready } : null),
    [hasPair, mode, scheme, setMode, ready],
  )

  // Register the theme's motion tokens as inertia named transitions so any
  // descendant can reference them by name ('state-hover', 'spring-fast-
  // spatial', ...). MotionConfig defaults reducedMotion to 'user', so the OS
  // accessibility setting is respected app-wide for free. Consumers can nest
  // their own <MotionConfig> to add names or scope reduced motion — nested
  // providers merge, child wins.
  //
  // A theme of another design system has no such tokens, as the default theme
  // has none, and a library component below it still animates by these names.
  // So the default names fill the gaps, and a name from above wins over a
  // default.
  const springs = springsOf(resolvedTheme)
  const { transitions: parentTransitions } = useMotionConfig()
  const transitions = React.useMemo(
    () =>
      springs
        ? transitionsOf(springs)
        : { ...defaultTransitions, ...parentTransitions },
    [springs, parentTransitions],
  )

  return (
    <ThemeContext.Provider value={resolvedTheme}>
      <ThemeModeContext.Provider value={modeValue}>
        <ThemeSchemeContext.Provider value={pair ? scheme : null}>
          <IconResolverContext.Provider
            value={iconResolver ?? parentIconResolver}
          >
            <MotionConfig transitions={transitions}>{children}</MotionConfig>
          </IconResolverContext.Provider>
        </ThemeSchemeContext.Provider>
      </ThemeModeContext.Provider>
    </ThemeContext.Provider>
  )
}
