import { useTheme } from '@rootnative/core'
import {
  Button,
  Card,
  Column,
  Container,
  NAVIGATION_BAR_HEIGHT,
  NavigationBar,
  type NavigationBarItem,
  Row,
  SnackbarProvider,
  Typography,
  useSnackbar,
  useSnackbarOffset,
} from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { useMemo, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'

const BAR_DESTINATIONS: NavigationBarItem[] = [
  { value: 'home', label: 'Home', icon: 'home-outline', selectedIcon: 'home' },
  { value: 'library', label: 'Library', icon: 'bookshelf' },
  {
    value: 'profile',
    label: 'Profile',
    icon: 'account-outline',
    selectedIcon: 'account',
  },
]

function PinnedBar() {
  useSnackbarOffset(NAVIGATION_BAR_HEIGHT)
  return (
    <NavigationBar
      items={BAR_DESTINATIONS}
      accessibilityLabel="Demo destinations"
      testID="snackbar-demo-bar"
    />
  )
}

function Demos() {
  const theme = useTheme<MaterialTheme>()
  const snackbar = useSnackbar()
  const [lastReason, setLastReason] = useState<string>('—')
  const [barPinned, setBarPinned] = useState(false)

  const scrollStyle = useMemo(
    () => [styles.scroll, { backgroundColor: theme.colors.surface }],
    [theme],
  )
  const mutedText = useMemo(
    () => ({ color: theme.colors.onSurfaceVariant }),
    [theme],
  )

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={scrollStyle}>
        <Container width="expanded" p="lg" gap="xl">
          <ScreenIntro />
          <Column gap="sm">
            <Typography variant="titleMedium">Message only</Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Typography variant="bodySmall" style={mutedText}>
                  Times out after the MD3 short duration (4s).
                </Typography>
                <Row gap="sm">
                  <Button
                    onPress={() => snackbar.show({ message: 'Photo saved' })}
                  >
                    Show
                  </Button>
                </Row>
              </Column>
            </Card>
          </Column>

          <Column gap="sm">
            <Typography variant="titleMedium">With an action</Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Typography variant="bodySmall" style={mutedText}>
                  A snackbar carrying an action waits indefinitely — an undo the
                  user never sees is worse than one that waits.
                </Typography>
                <Row gap="sm">
                  <Button
                    variant="tonal"
                    onPress={() =>
                      snackbar.show({
                        message: 'Message deleted',
                        actionLabel: 'Undo',
                        onAction: () => setLastReason('undo pressed'),
                        onDismiss: (reason) => setLastReason(reason),
                      })
                    }
                  >
                    Show
                  </Button>
                </Row>
                <Typography variant="labelSmall" style={mutedText}>
                  Last dismissal: {lastReason}
                </Typography>
              </Column>
            </Card>
          </Column>

          <Column gap="sm">
            <Typography variant="titleMedium">Close button</Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Typography variant="bodySmall" style={mutedText}>
                  showCloseIcon gives an indefinite snackbar a way out.
                </Typography>
                <Row gap="sm">
                  <Button
                    variant="outlined"
                    onPress={() =>
                      snackbar.show({
                        message: 'Sync paused while offline',
                        duration: 'indefinite',
                        showCloseIcon: true,
                      })
                    }
                  >
                    Show
                  </Button>
                </Row>
              </Column>
            </Card>
          </Column>

          <Column gap="sm">
            <Typography variant="titleMedium">Queue</Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Typography variant="bodySmall" style={mutedText}>
                  One at a time, FIFO. `replace` jumps the visible one instead
                  of queueing behind it.
                </Typography>
                <Row gap="sm" wrap>
                  <Button
                    variant="tonal"
                    onPress={() => {
                      snackbar.show({ message: 'First' })
                      snackbar.show({ message: 'Second' })
                      snackbar.show({ message: 'Third' })
                    }}
                  >
                    Queue three
                  </Button>
                  <Button
                    variant="outlined"
                    onPress={() =>
                      snackbar.show({
                        message: 'Jumped the queue',
                        replace: true,
                      })
                    }
                  >
                    Replace
                  </Button>
                  <Button variant="text" onPress={() => snackbar.clear()}>
                    Clear
                  </Button>
                </Row>
              </Column>
            </Card>
          </Column>

          <Column gap="sm">
            <Typography variant="titleMedium">Two lines</Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Typography variant="bodySmall" style={mutedText}>
                  48dp single line, 68dp at two. Longer text truncates.
                </Typography>
                <Row gap="sm">
                  <Button
                    variant="outlined"
                    onPress={() =>
                      snackbar.show({
                        message:
                          'Your changes were saved to the shared workspace and are visible to everyone on the team.',
                        actionLabel: 'View',
                        onAction: () => {},
                      })
                    }
                  >
                    Show
                  </Button>
                </Row>
              </Column>
            </Card>
          </Column>

          <Column gap="sm">
            <Typography variant="titleMedium">Color overrides</Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Row gap="sm">
                  <Button
                    variant="outlined"
                    onPress={() =>
                      snackbar.show({
                        message: 'Upload failed',
                        actionLabel: 'Retry',
                        onAction: () => {},
                        containerColor: theme.colors.errorContainer,
                        contentColor: theme.colors.onErrorContainer,
                        actionColor: theme.colors.error,
                      })
                    }
                  >
                    Error styling
                  </Button>
                </Row>
              </Column>
            </Card>
          </Column>

          <Column gap="sm">
            <Typography variant="titleMedium">
              Above a navigation bar
            </Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Typography variant="bodySmall" style={mutedText}>
                  The pinned bar calls useSnackbarOffset(NAVIGATION_BAR_HEIGHT),
                  so the snackbar shows 16dp above the bar.
                </Typography>
                <Row gap="sm" wrap>
                  <Button
                    variant="tonal"
                    onPress={() => setBarPinned((pinned) => !pinned)}
                  >
                    {barPinned ? 'Remove the bar' : 'Pin a bar'}
                  </Button>
                  <Button
                    variant="outlined"
                    onPress={() =>
                      snackbar.show({ message: 'Saved to your library' })
                    }
                  >
                    Show above the bar
                  </Button>
                </Row>
              </Column>
            </Card>
          </Column>
          <ScreenNavFooter />
        </Container>
      </ScrollView>
      {barPinned ? <PinnedBar /> : null}
    </View>
  )
}

// No <PortalHost> here on purpose: the root layout already mounts one above
// the AppBar. An unnamed host inside another shadows it with a store of its
// own, which would confine the snackbar to the area below the AppBar.
export function generateMetadata() {
  return catalogMetadata('/snackbar')
}

export default function SnackbarScreen() {
  return (
    <SnackbarProvider>
      <Demos />
    </SnackbarProvider>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
})
