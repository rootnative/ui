import { useTheme } from '@rootnative/core'
import {
  BottomSheet,
  Button,
  Card,
  Column,
  Container,
  Icon,
  ListItem,
  Row,
  TextField,
  Typography,
} from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { useMemo, useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'

type OpenSheet = 'basic' | 'snap' | 'standard' | 'persistent' | 'form' | null

const PLACES = Array.from({ length: 12 }, (_, i) => `Place ${i + 1}`)

function DemoIcon({ name }: { name: string }) {
  const theme = useTheme<MaterialTheme>()
  return <Icon source={name} size={24} color={theme.colors.onSurfaceVariant} />
}

export function generateMetadata() {
  return catalogMetadata('/bottom-sheet')
}

export default function BottomSheetScreen() {
  const theme = useTheme<MaterialTheme>()
  const [open, setOpen] = useState<OpenSheet>(null)
  const [snapIndex, setSnapIndex] = useState(0)
  const [name, setName] = useState('')
  const [query, setQuery] = useState('')

  const close = () => setOpen(null)
  const search = query.trim().toLowerCase()
  const places = PLACES.filter((place) => place.toLowerCase().includes(search))

  const scrollStyle = useMemo(
    () => [styles.scroll, { backgroundColor: theme.colors.surface }],
    [theme],
  )
  const mutedText = useMemo(
    () => ({ color: theme.colors.onSurfaceVariant }),
    [theme],
  )

  return (
    <>
      <ScrollView contentContainerStyle={scrollStyle}>
        <Container width="expanded" p="lg" gap="xl">
          <ScreenIntro />

          <Column gap="sm">
            <Typography variant="titleMedium">Modal</Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Typography variant="bodySmall" style={mutedText}>
                  Content-sized sheet over a scrim. Drag the handle down, tap
                  the scrim, or press the Android back button to dismiss.
                </Typography>
                <Row gap="sm">
                  <Button onPress={() => setOpen('basic')}>Open</Button>
                </Row>
              </Column>
            </Card>
          </Column>

          <Column gap="sm">
            <Typography variant="titleMedium">Text field</Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Typography variant="bodySmall" style={mutedText}>
                  The sheet moves above the on-screen keyboard while you type.
                </Typography>
                <Row gap="sm">
                  <Button
                    variant="tonal"
                    testID="open-form"
                    onPress={() => setOpen('form')}
                  >
                    Open
                  </Button>
                </Row>
              </Column>
            </Card>
          </Column>

          <Column gap="sm">
            <Typography variant="titleMedium">Snap points</Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Typography variant="bodySmall" style={mutedText}>
                  snapPoints={"{['50%', '90%']}"} — a fling or a slow drag moves
                  between them; below the lowest one it dismisses. Currently at
                  index {snapIndex}. While you search, each snap point fits the
                  space above the keyboard.
                </Typography>
                <Row gap="sm">
                  <Button
                    variant="tonal"
                    testID="open-snap"
                    onPress={() => setOpen('snap')}
                  >
                    Open
                  </Button>
                </Row>
              </Column>
            </Card>
          </Column>

          <Column gap="sm">
            <Typography variant="titleMedium">Standard</Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Typography variant="bodySmall" style={mutedText}>
                  {'variant="standard"'} — no scrim, and the screen behind stays
                  interactive.
                </Typography>
                <Row gap="sm">
                  <Button
                    variant="outlined"
                    onPress={() => setOpen('standard')}
                  >
                    Open
                  </Button>
                </Row>
              </Column>
            </Card>
          </Column>

          <Column gap="sm">
            <Typography variant="titleMedium">Non-dismissable</Typography>
            <Card variant="outlined">
              <Column p="md" gap="sm">
                <Typography variant="bodySmall" style={mutedText}>
                  dismissable={'{false}'} — drags below the lowest snap
                  rubber-band back, and the scrim stops responding. An action
                  inside has to close it.
                </Typography>
                <Row gap="sm">
                  <Button
                    variant="outlined"
                    testID="open-persistent"
                    onPress={() => setOpen('persistent')}
                  >
                    Open
                  </Button>
                </Row>
              </Column>
            </Card>
          </Column>

          <ScreenNavFooter />
        </Container>
      </ScrollView>

      <BottomSheet visible={open === 'basic'} onDismiss={close}>
        <Column p="lg" pt={0} gap="md">
          <Typography variant="titleMedium">Share file</Typography>
          <ListItem
            headlineText="Copy link"
            leadingContent={<DemoIcon name="link-variant" />}
            onPress={close}
          />
          <ListItem
            headlineText="Send by email"
            leadingContent={<DemoIcon name="email-outline" />}
            onPress={close}
          />
          <ListItem
            headlineText="Save to device"
            leadingContent={<DemoIcon name="download-outline" />}
            onPress={close}
          />
          <Button variant="text" onPress={close}>
            Cancel
          </Button>
        </Column>
      </BottomSheet>

      <BottomSheet
        visible={open === 'form'}
        onDismiss={close}
        testID="form-sheet"
      >
        {/* In landscape, the space above the keyboard can be shorter than
            the form. */}
        <ScrollView keyboardShouldPersistTaps="handled">
          <Column p="lg" pt={0} gap="md">
            <Typography variant="titleMedium">Rename file</Typography>
            <TextField
              testID="form-field"
              label="Name"
              // Android phones show a full-screen editor in landscape, which
              // would hide the sheet.
              disableFullscreenUI
              value={name}
              onChangeText={setName}
            />
            <Button testID="form-save" onPress={close}>
              Save
            </Button>
          </Column>
        </ScrollView>
      </BottomSheet>

      <BottomSheet
        visible={open === 'snap'}
        onDismiss={close}
        snapPoints={['50%', '90%']}
        onSnapIndexChange={setSnapIndex}
      >
        <ScrollView>
          <Column p="lg" pt={0} gap="md">
            <Typography variant="titleMedium">Nearby places</Typography>
            <Typography variant="bodyMedium" style={mutedText}>
              Drag the handle up to expand to 90%, down to return to 50%, and
              past that to dismiss. A fast fling skips straight there. The list
              scrolls inside the sheet.
            </Typography>
            <TextField
              testID="snap-search"
              label="Search places"
              disableFullscreenUI
              value={query}
              onChangeText={setQuery}
            />
            {places.map((place) => (
              <ListItem
                key={place}
                headlineText={place}
                supportingText="2.4 km away"
                leadingContent={<DemoIcon name="map-marker-outline" />}
              />
            ))}
          </Column>
        </ScrollView>
      </BottomSheet>

      <BottomSheet
        visible={open === 'standard'}
        onDismiss={close}
        variant="standard"
      >
        <Column p="lg" pt={0} gap="md">
          <Typography variant="titleMedium">Now playing</Typography>
          <Typography variant="bodyMedium" style={mutedText}>
            The screen behind this sheet still scrolls and its buttons still
            press. Drag the handle down to dismiss.
          </Typography>
        </Column>
      </BottomSheet>

      <BottomSheet
        visible={open === 'persistent'}
        onDismiss={close}
        dismissable={false}
      >
        <Column p="lg" pt={0} gap="md">
          <Typography variant="titleMedium">Accept the terms</Typography>
          <Typography variant="bodyMedium" style={mutedText}>
            This sheet only closes through one of its actions.
          </Typography>
          <Row gap="sm">
            <Button variant="text" onPress={close}>
              Decline
            </Button>
            <Button onPress={close}>Accept</Button>
          </Row>
        </Column>
      </BottomSheet>
    </>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
})
