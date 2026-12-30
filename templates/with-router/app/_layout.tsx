import { ThemeProvider, useThemeMode } from '@rootnative/core'
import { mdiResolver } from '@rootnative/material3/mdi'
import { PortalHost } from '@rootnative/material3/portal'
import { darkTheme, lightTheme } from '@rootnative/material3/theme'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

/**
 * Keeps the status bar readable against the current theme. `scheme` is the
 * resolved 'light' | 'dark' — `mode` may be 'system', which tells you what was
 * asked for rather than what is on screen.
 */
function ThemedStatusBar() {
  const { scheme } = useThemeMode()

  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
}

export default function RootLayout() {
  return (
    // Follows the OS light/dark setting. Call `setMode()` from `useThemeMode()`
    // to override it, and pass `storage={AsyncStorage}` to remember the choice.
    // `mdiResolver` renders string icon names (`leadingIcon="check"`) with
    // MaterialCommunityIcons. Replace it to use another icon set.
    <ThemeProvider
      theme={{ light: lightTheme, dark: darkTheme }}
      iconResolver={mdiResolver}
    >
      {/*
        PortalHost is required by BottomSheet, Dialog, Snackbar, Menu and
        Tooltip — without it they render nothing at all. It wraps the
        navigator rather than sitting inside a screen, because a host inside a
        screen cannot paint above it.
      */}
      <PortalHost>
        <Stack screenOptions={{ headerShown: false }} />
      </PortalHost>
      <ThemedStatusBar />
    </ThemeProvider>
  )
}
