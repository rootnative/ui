import { useTheme } from '@rootnative/core'
import {
  Button,
  Card,
  Column,
  Container,
  Divider,
  IconButton,
  Menu,
  Row,
  Typography,
} from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { selectRTL } from '@rootnative/utils'
import { useMemo, useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'

const SORTS = ['Name', 'Date modified', 'Size'] as const

function MenuScreenContent() {
  const theme = useTheme<MaterialTheme>()
  const [lastAction, setLastAction] = useState('nothing yet')
  const [controlledOpen, setControlledOpen] = useState(false)
  const [sort, setSort] = useState<(typeof SORTS)[number]>('Name')
  const [showHidden, setShowHidden] = useState(false)
  const [verticalSort, setVerticalSort] =
    useState<(typeof SORTS)[number]>('Name')
  const [verticalShowHidden, setVerticalShowHidden] = useState(false)

  const scrollStyle = useMemo(
    () => [styles.scroll, { backgroundColor: theme.colors.surface }],
    [theme],
  )
  const mutedText = useMemo(
    () => ({ color: theme.colors.onSurfaceVariant }),
    [theme],
  )

  return (
    <ScrollView contentContainerStyle={scrollStyle}>
      <Container width="expanded" p="lg" gap="xl">
        <ScreenIntro />
        <Column gap="sm">
          <Typography variant="titleMedium">Self-managing</Typography>
          <Card variant="outlined">
            <Column p="md" gap="sm">
              <Typography variant="bodySmall" style={mutedText}>
                No `visible` prop — Menu hooks the anchor&apos;s press, closes
                on an outside press, on an item press, and on Android back.
              </Typography>
              <Row gap="sm" align="center" justify="space-between">
                <Typography variant="bodyMedium">
                  Last action: {lastAction}
                </Typography>
                <Menu
                  anchor={
                    <IconButton
                      icon="dots-vertical"
                      accessibilityLabel="More actions"
                    />
                  }
                  align="end"
                >
                  <Menu.Item
                    label="Edit"
                    leadingIcon="pencil-outline"
                    onPress={() => setLastAction('Edit')}
                  />
                  <Menu.Item
                    label="Duplicate"
                    leadingIcon="content-copy"
                    onPress={() => setLastAction('Duplicate')}
                  />
                  <Divider />
                  <Menu.Item
                    label="Delete"
                    leadingIcon="trash-can-outline"
                    contentColor={theme.colors.error}
                    onPress={() => setLastAction('Delete')}
                  />
                </Menu>
              </Row>
            </Column>
          </Card>
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Controlled</Typography>
          <Card variant="outlined">
            <Column p="md" gap="sm">
              <Typography variant="bodySmall" style={mutedText}>
                `visible` + `onDismiss` put you in charge. The items below keep
                the menu open with closeOnPress={'{false}'} so you can flip
                several at once.
              </Typography>
              <Row gap="sm" align="center">
                <Menu
                  visible={controlledOpen}
                  onDismiss={() => setControlledOpen(false)}
                  anchor={
                    <Button
                      variant="outlined"
                      trailingIcon="chevron-down"
                      onPress={() => setControlledOpen(true)}
                    >
                      {`Sort: ${sort}`}
                    </Button>
                  }
                >
                  {SORTS.map((option) => (
                    <Menu.Item
                      key={option}
                      label={option}
                      selected={option === sort}
                      leadingIcon={option === sort ? 'check' : undefined}
                      closeOnPress={false}
                      onPress={() => setSort(option)}
                    />
                  ))}
                  <Divider />
                  <Menu.Item
                    label="Show hidden files"
                    checked={showHidden}
                    leadingIcon={showHidden ? 'check' : undefined}
                    closeOnPress={false}
                    onPress={() => setShowHidden((prev) => !prev)}
                  />
                  <Menu.Item
                    label="Done"
                    onPress={() => setControlledOpen(false)}
                  />
                </Menu>
              </Row>
              <Typography variant="bodySmall" style={mutedText}>
                Hidden files: {showHidden ? 'shown' : 'hidden'}
              </Typography>
            </Column>
          </Card>
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Vertical</Typography>
          <Card variant="outlined">
            <Column p="md" gap="sm">
              <Typography variant="bodySmall" style={mutedText}>
                variant=&quot;vertical&quot; is the MD3 Expressive menu. The
                first and the last item round their outer corners, and a
                selected item morphs to 12dp corners. Menu.Group splits it into
                groups, each on its own surface, 2dp apart.
                colorStyle=&quot;vibrant&quot; puts it on the tertiary colors.
                In Groups, the check grows in on the selected sort, the eye
                becomes a check while hidden files show, and the last group has
                supporting text.
              </Typography>
              <Row gap="sm" align="center" wrap>
                <Menu
                  variant="vertical"
                  anchor={
                    <Button variant="outlined" trailingIcon="chevron-down">
                      {`Sort: ${verticalSort}`}
                    </Button>
                  }
                >
                  {SORTS.map((option) => (
                    <Menu.Item
                      key={option}
                      label={option}
                      selected={option === verticalSort}
                      closeOnPress={false}
                      onPress={() => setVerticalSort(option)}
                    />
                  ))}
                  <Menu.Item
                    label="Show hidden files"
                    leadingIcon="eye-outline"
                    checked={verticalShowHidden}
                    closeOnPress={false}
                    onPress={() => setVerticalShowHidden((prev) => !prev)}
                  />
                  <Menu.Item label="Archive" leadingIcon="archive" disabled />
                </Menu>
                <Menu
                  variant="vertical"
                  anchor={
                    <Button variant="outlined" trailingIcon="chevron-down">
                      Groups
                    </Button>
                  }
                >
                  <Menu.Group label="Sort by">
                    {SORTS.map((option) => (
                      <Menu.Item
                        key={option}
                        label={option}
                        selected={option === verticalSort}
                        selectedLeadingIcon="check"
                        closeOnPress={false}
                        onPress={() => setVerticalSort(option)}
                      />
                    ))}
                  </Menu.Group>
                  <Menu.Group label="View">
                    <Menu.Item
                      label="Show hidden files"
                      leadingIcon="eye-outline"
                      selectedLeadingIcon="check"
                      checked={verticalShowHidden}
                      closeOnPress={false}
                      onPress={() => setVerticalShowHidden((prev) => !prev)}
                    />
                  </Menu.Group>
                  <Menu.Group>
                    <Menu.Item
                      label="Archive"
                      leadingIcon="archive"
                      supportingText="Hide it from the list"
                      onPress={() => setLastAction('Archive')}
                    />
                    <Menu.Item
                      label="Delete"
                      leadingIcon="trash-can-outline"
                      supportingText="You can't undo this"
                      onPress={() => setLastAction('Delete')}
                    />
                  </Menu.Group>
                </Menu>
                <Menu
                  variant="vertical"
                  colorStyle="vibrant"
                  anchor={
                    <Button variant="outlined" trailingIcon="chevron-down">
                      Vibrant
                    </Button>
                  }
                >
                  <Menu.Group label="Sort by">
                    {SORTS.map((option) => (
                      <Menu.Item
                        key={option}
                        label={option}
                        selected={option === verticalSort}
                        closeOnPress={false}
                        onPress={() => setVerticalSort(option)}
                      />
                    ))}
                  </Menu.Group>
                  <Menu.Group>
                    <Menu.Item
                      label="Show hidden files"
                      leadingIcon="eye-outline"
                      trailingText="⌘H"
                      checked={verticalShowHidden}
                      closeOnPress={false}
                      onPress={() => setVerticalShowHidden((prev) => !prev)}
                    />
                    <Menu.Item label="Archive" leadingIcon="archive" disabled />
                  </Menu.Group>
                </Menu>
              </Row>
            </Column>
          </Card>
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Placement</Typography>
          <Card variant="outlined">
            <Column p="md" gap="sm">
              <Typography variant="bodySmall" style={mutedText}>
                `side` and `align` are preferences, not commands — a menu that
                would run off the screen flips to the roomier side and shifts
                back inside the edge.
              </Typography>
              <Row gap="sm" wrap>
                <Menu anchor={<Button variant="tonal">Below · start</Button>}>
                  <Menu.Item label="First" />
                  <Menu.Item label="Second" />
                </Menu>
                <Menu
                  align="end"
                  anchor={<Button variant="tonal">Below · end</Button>}
                >
                  <Menu.Item label="First" />
                  <Menu.Item label="Second" />
                </Menu>
                <Menu
                  side="top"
                  align="center"
                  offset={8}
                  anchor={<Button variant="tonal">Above · center</Button>}
                >
                  <Menu.Item label="First" />
                  <Menu.Item label="Second" />
                </Menu>
              </Row>
            </Column>
          </Card>
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Item anatomy</Typography>
          <Card variant="outlined">
            <Column p="md" gap="sm">
              <Typography variant="bodySmall" style={mutedText}>
                Leading icon, label, trailing text, trailing icon, and the
                disabled state at 38%.
              </Typography>
              <Row gap="sm">
                <Menu anchor={<Button variant="outlined">Open</Button>}>
                  <Menu.Item
                    label="New window"
                    leadingIcon="window-maximize"
                    trailingText="⌘N"
                  />
                  <Menu.Item
                    label="Settings"
                    leadingIcon="cog-outline"
                    trailingText="⌘,"
                  />
                  <Menu.Item
                    label="Open recent"
                    leadingIcon="history"
                    trailingIcon={selectRTL('chevron-right', 'chevron-left')}
                  />
                  <Divider />
                  <Menu.Item
                    label="Paste"
                    leadingIcon="content-paste"
                    disabled
                  />
                </Menu>
              </Row>
            </Column>
          </Card>
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Scrolling</Typography>
          <Card variant="outlined">
            <Column p="md" gap="sm">
              <Typography variant="bodySmall" style={mutedText}>
                A menu taller than the space on its side caps at the available
                height and scrolls. `maxHeight` caps it sooner — it only ever
                makes the menu shorter, never taller than what fits.
              </Typography>
              <Row gap="sm" wrap>
                <Menu anchor={<Button variant="outlined">30 items</Button>}>
                  {Array.from({ length: 30 }, (_, index) => (
                    <Menu.Item key={index} label={`Item ${index + 1}`} />
                  ))}
                </Menu>
                <Menu
                  maxHeight={240}
                  anchor={<Button variant="outlined">Capped to 240</Button>}
                >
                  {Array.from({ length: 30 }, (_, index) => (
                    <Menu.Item key={index} label={`Item ${index + 1}`} />
                  ))}
                </Menu>
              </Row>
            </Column>
          </Card>
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Overrides</Typography>
          <Card variant="outlined">
            <Column p="md" gap="sm">
              <Typography variant="bodySmall" style={mutedText}>
                `containerColor` on the surface, `contentColor` on an item — the
                state layers re-derive from both.
              </Typography>
              <Row gap="sm">
                <Menu
                  containerColor={theme.colors.secondaryContainer}
                  anchor={<Button variant="text">Tinted</Button>}
                >
                  <Menu.Item
                    label="Archive"
                    leadingIcon="archive-outline"
                    contentColor={theme.colors.onSecondaryContainer}
                  />
                  <Menu.Item
                    label="Report"
                    leadingIcon="flag-outline"
                    contentColor={theme.colors.error}
                  />
                </Menu>
              </Row>
            </Column>
          </Card>
        </Column>
        <ScreenNavFooter />
      </Container>
    </ScrollView>
  )
}

// No PortalHost here on purpose — the root layout mounts one above the AppBar,
// which is what gives the tall "Scrolling" menu the whole window to open into.
export function generateMetadata() {
  return catalogMetadata('/menu')
}

export default function MenuScreen() {
  return <MenuScreenContent />
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
})
