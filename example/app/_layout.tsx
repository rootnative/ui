import { ThemeProvider, useTheme, useThemeMode } from '@rootnative/core'
import { LoupeProbe } from '@rootnative/loupe-probe'
import { AppBar, IconButton, Layout, PortalHost } from '@rootnative/material3'
import { mdiResolver } from '@rootnative/material3/mdi'
import {
  darkTheme,
  lightTheme,
  type MaterialTheme,
} from '@rootnative/material3/theme'
import { RouteHead } from '@rootnative/seo/expo-router'
import { SeoProvider } from '@rootnative/seo/react'
import { isRTLDirection } from '@rootnative/utils'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import { Stack, usePathname, useRouter, useSegments } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as Updates from 'expo-updates'
import { useMemo } from 'react'
import { Alert, I18nManager, Platform, StyleSheet, View } from 'react-native'
import { findEntry } from '../src/catalog'
import { JumpMenu } from '../src/JumpMenu'
import { catalogMeta } from '../src/metadata'
import { site } from '../src/site'
import { useHydrated } from '../src/use-hydrated'

// Restore the persisted RTL preference on web before the first render.
// The document `dir` attribute is the one switch that the browser, the web
// runtime, and the library all read. react-native-web ships `I18nManager` as
// a stub, so `forceRTL` can't be the switch there. The bundle runs after the
// HTML is parsed, so the attribute is in place before React mounts.
if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
  try {
    const stored = localStorage.getItem('forceRTL')
    if (stored === 'true') {
      document.documentElement.setAttribute('dir', 'rtl')
    }
  } catch {
    // Ignore storage errors (SSR, private browsing, etc.)
  }
}

// The docs home page shows this app in a frame (`?embed=1`). The frame and the
// docs page share one history list, and on iOS `history.back()` in the frame
// moves the docs page to its previous page.
const isInFrame =
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  window.self !== window.top

/**
 * The last named segment. A group `(name)` is invisible, and a dynamic
 * segment `[slug]` takes the name of its parent, so `/showcase/[slug]` is
 * titled "Showcase" and the screen names the entry in its own heading.
 */
function resolveRouteName(segments: string[]): string {
  const namedSegments = segments.filter(
    (segment) => !segment.startsWith('(') && !segment.startsWith('['),
  )
  const currentSegment = namedSegments[namedSegments.length - 1]

  return currentSegment ?? 'index'
}

/**
 * Prefer the catalog's label so the bar reads "TextField" / "FAB" rather than
 * the title-cased slug ("Text Field" / "Fab"), and matches what `ScreenIntro`
 * prints. Falls back to the slug for routes outside the catalog.
 */
function resolveTitle(routeName: string): string {
  if (routeName === 'index') {
    return 'Home'
  }

  if (routeName === '+not-found') {
    return 'Not found'
  }

  const entry = findEntry(`/${routeName}`)

  if (entry) {
    return entry.label
  }

  return routeName
    .replace(/^\[|\]$/g, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

/**
 * The head of a route that renders no `PageHead`: the component screens, from
 * the catalog. The home and the not-found screens render their own, and a
 * `PageHead` wins the whole page.
 */
function routeDefaults(pathname: string) {
  const meta = catalogMeta(pathname)
  if (meta) {
    return meta
  }
  const routeName = resolveRouteName(pathname.split('/').filter(Boolean))
  return { title: resolveTitle(routeName), url: pathname }
}

// Expo Go sets the layout direction from `extra.supportsRTL` and
// `extra.forcesRTL` of the app config on each load, so a `forceRTL` call
// doesn't survive the reload there.
const IN_EXPO_GO =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient

async function toggleRTL() {
  const nextIsRTL = !isRTLDirection()

  if (Platform.OS === 'web') {
    try {
      localStorage.setItem('forceRTL', String(nextIsRTL))
    } catch {
      // Ignore storage errors
    }
    window.location.reload()
  } else if (IN_EXPO_GO) {
    Alert.alert(
      'RTL needs a build or the web demo',
      'Expo Go takes the layout direction from the app config each time the app loads, so this button can\'t change it here. To see RTL, open the web demo, use a development build, or set "extra.forcesRTL" to true in app.json and start the app again.',
    )
  } else {
    I18nManager.allowRTL(true)
    I18nManager.forceRTL(nextIsRTL)
    try {
      await Updates.reloadAsync()
    } catch {
      // A development build has no update to load again.
      Alert.alert(
        'Restart required',
        `The layout direction is now ${nextIsRTL ? 'RTL' : 'LTR'}. Close the app and open it again to see it.`,
      )
    }
  }
}

function RootLayoutContent() {
  const theme = useTheme<MaterialTheme>()
  const { scheme, setMode } = useThemeMode()
  const router = useRouter()
  const segments = useSegments()
  const pathname = usePathname()
  const routeName = useMemo(() => resolveRouteName(segments), [segments])
  const title = useMemo(() => resolveTitle(routeName), [routeName])
  const canGoBack = routeName !== 'index'
  const isDarkTheme = scheme === 'dark'
  // The export server renders LTR, so the hydration render must do the same.
  const hydrated = useHydrated()
  const isRTL = hydrated && isRTLDirection()
  const statusBarStyle = isDarkTheme ? 'light' : 'dark'
  // Native screens render an opaque background of their own, so the themed
  // one from <Layout> can't show through — push it onto the screen instead.
  const stackScreenOptions = useMemo(
    () => ({
      headerShown: false,
      contentStyle: { backgroundColor: theme.colors.background },
    }),
    [theme.colors.background],
  )
  // Built as `trailing` rather than `actions` because the jump menu is a
  // <Menu> anchored on its own IconButton, which the AppBarAction shape can't
  // express. The 48dp frames match what AppBar wraps its own actions in.
  const appBarTrailing = useMemo(
    () => (
      <View style={styles.actionsRow}>
        <View style={styles.iconFrame}>
          <JumpMenu />
        </View>
        <View style={styles.iconFrame}>
          <IconButton
            icon={
              isRTL ? 'format-pilcrow-arrow-left' : 'format-pilcrow-arrow-right'
            }
            size="small"
            variant="standard"
            accessibilityLabel={
              isRTL ? 'Switch to LTR layout' : 'Switch to RTL layout'
            }
            onPress={toggleRTL}
          />
        </View>
        <View style={styles.iconFrame}>
          <IconButton
            icon={isDarkTheme ? 'white-balance-sunny' : 'weather-night'}
            size="small"
            variant="standard"
            accessibilityLabel={
              isDarkTheme ? 'Switch to light theme' : 'Switch to dark theme'
            }
            onPress={() => setMode(isDarkTheme ? 'light' : 'dark')}
          />
        </View>
      </View>
    ),
    [isDarkTheme, isRTL, setMode],
  )

  return (
    <>
      {/*
        SDK 57 enforces edge-to-edge on Android, so expo-status-bar dropped
        `backgroundColor` and `translucent`. The app draws behind the status
        bar now; the AppBar's top inset is what keeps content clear of it.
      */}
      <StatusBar animated={false} style={statusBarStyle} />
      {/*
        One host at the root, around the Layout, so overlays get the whole
        window. Each overlay pads its own safe-area insets, so a host inside
        the Layout padding would get them twice. A per-screen host would sit
        below the AppBar and give anchored overlays (Menu, Tooltip) a shorter
        layer to open into. Screens that demonstrate Portal itself still mount
        their own — an unnamed host inside another one shadows it with a store
        of its own.
      */}
      <PortalHost>
        <Layout>
          <AppBar
            elevated
            title={title}
            canGoBack={canGoBack}
            onBackPress={() => {
              if (isInFrame) {
                router.replace({ pathname: '/', params: { embed: '1' } })
              } else if (router.canGoBack()) {
                router.back()
              } else {
                router.replace('/')
              }
            }}
            trailing={appBarTrailing}
            insetTop
          />
          {/* `main` renders `<main>` on the web, one per page, around the
              screen. The bar above it is the `banner`, outside it. */}
          <View role="main" style={styles.main}>
            <Stack screenOptions={stackScreenOptions} />
          </View>
          {/* After the navigator: the screen renders first, so its PageHead
              claims the route before RouteHead reads the claim. */}
          <RouteHead defaults={routeDefaults} />
        </Layout>
      </PortalHost>
      {/* Gives loupe the app's safe area, route and theme in a dev build.
          The theme comes from the app's own switch, not the system. It
          renders nothing in a release build. loupe doesn't drive a
          browser, so the web page keeps its DOM as it was. */}
      {Platform.OS === 'web' ? null : (
        <LoupeProbe route={pathname} colorScheme={scheme} />
      )}
    </>
  )
}

const styles = StyleSheet.create({
  main: {
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconFrame: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
})

export default function RootLayout() {
  return (
    <ThemeProvider
      theme={{ light: lightTheme, dark: darkTheme }}
      iconResolver={mdiResolver}
    >
      <SeoProvider site={site}>
        <RootLayoutContent />
      </SeoProvider>
    </ThemeProvider>
  )
}
