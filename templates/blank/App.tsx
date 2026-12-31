import { ThemeProvider, useTheme, useThemeMode } from '@rootnative/core'
import { Box, Column, Typography, Card } from '@rootnative/material3'
import { mdiResolver } from '@rootnative/material3/mdi'
import { PortalHost } from '@rootnative/material3/portal'
import {
  darkTheme,
  lightTheme,
  type MaterialTheme,
} from '@rootnative/material3/theme'
import { StatusBar } from 'expo-status-bar'
import { StyleSheet } from 'react-native'

function HomeScreen() {
  const theme = useTheme<MaterialTheme>()

  return (
    <Box
      flex={1}
      align="center"
      justify="center"
      style={{ backgroundColor: theme.colors.surface }}
    >
      <Column gap="lg" style={styles.content}>
        <Column gap="sm">
          <Typography variant="headlineMedium">
            Welcome to Root Native
          </Typography>
          <Typography
            variant="bodyLarge"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            React Native components in your design
          </Typography>
        </Column>

        <Card variant="filled">
          <Column px="lg" py="lg" gap="md">
            <Typography variant="titleMedium">Get Started</Typography>
            <Typography
              variant="bodyMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Edit App.tsx to start building your app.
            </Typography>
          </Column>
        </Card>
      </Column>
    </Box>
  )
}

/**
 * Keeps the status bar readable against the current theme. `scheme` is the
 * resolved 'light' | 'dark' — `mode` may be 'system', which tells you what was
 * asked for rather than what is on screen.
 */
function ThemedStatusBar() {
  const { scheme } = useThemeMode()

  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
}

export default function App() {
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
        Tooltip — without it they render nothing at all. Keep it wrapping the
        app content, because a host inside a screen cannot paint above it.
      */}
      <PortalHost>
        <HomeScreen />
      </PortalHost>
      <ThemedStatusBar />
    </ThemeProvider>
  )
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 600,
    paddingHorizontal: 16,
  },
})
