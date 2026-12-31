import { useTheme } from '@rootnative/core'
import { Motion, useScroll } from '@rootnative/inertia'
import {
  Button,
  Card,
  Column,
  Container,
  IconButton,
  Toolbar,
  type ToolbarArrangement,
  type ToolbarColorStyle,
  type ToolbarVariant,
  Typography,
} from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { useMemo, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'

type Format = 'bold' | 'italic' | 'underline'

const FORMATS: { key: Format; icon: string; label: string }[] = [
  { key: 'bold', icon: 'format-bold', label: 'Bold' },
  { key: 'italic', icon: 'format-italic', label: 'Italic' },
  { key: 'underline', icon: 'format-underline', label: 'Underline' },
]

type Tool = 'draw' | 'erase' | 'shapes' | 'text'

const TOOLS: { key: Tool; icon: string; label: string }[] = [
  { key: 'draw', icon: 'pencil-outline', label: 'Draw' },
  { key: 'erase', icon: 'eraser', label: 'Erase' },
  { key: 'shapes', icon: 'shape-outline', label: 'Shapes' },
  { key: 'text', icon: 'format-text', label: 'Text' },
]

function VerticalDemo({ onAction }: { onAction: (message: string) => void }) {
  const [tool, setTool] = useState<Tool>('draw')

  return (
    <View style={styles.overFrame}>
      <ScrollView
        nestedScrollEnabled
        contentContainerStyle={styles.verticalScrollContent}
      >
        {Array.from({ length: 12 }, (_, index) => (
          <Typography key={index} variant="bodyMedium">
            Canvas row {index + 1}
          </Typography>
        ))}
      </ScrollView>
      <View style={[StyleSheet.absoluteFill, styles.verticalLayer]}>
        <Toolbar orientation="vertical" style={styles.verticalToolbar}>
          {TOOLS.map((item) => (
            <IconButton
              key={item.key}
              variant="standard"
              icon={item.icon}
              accessibilityLabel={item.label}
              selected={tool === item.key}
              onSelectedChange={() => {
                setTool(item.key)
                onAction(`${item.label} tool.`)
              }}
            />
          ))}
        </Toolbar>
      </View>
    </View>
  )
}

function FormatToolbar({
  colorStyle,
  onAction,
}: {
  colorStyle: ToolbarColorStyle
  onAction: (message: string) => void
}) {
  const [selected, setSelected] = useState<Record<Format, boolean>>({
    bold: true,
    italic: false,
    underline: false,
  })

  return (
    <Toolbar colorStyle={colorStyle}>
      {FORMATS.map((format) => (
        <IconButton
          key={format.key}
          variant="standard"
          icon={format.icon}
          accessibilityLabel={format.label}
          selected={selected[format.key]}
          onSelectedChange={(next) => {
            setSelected((current) => ({ ...current, [format.key]: next }))
            onAction(`${format.label} ${next ? 'on' : 'off'}.`)
          }}
        />
      ))}
      <IconButton
        variant="standard"
        icon="link-variant"
        accessibilityLabel="Insert link"
        onPress={() => onAction('Insert link pressed.')}
      />
      <IconButton
        variant="standard"
        icon="format-clear"
        accessibilityLabel="Clear formatting"
        disabled
      />
    </Toolbar>
  )
}

function OverContentDemo({
  onAction,
}: {
  onAction: (message: string) => void
}) {
  return (
    <View style={styles.overFrame}>
      <ScrollView
        nestedScrollEnabled
        contentContainerStyle={styles.overScrollContent}
      >
        {Array.from({ length: 12 }, (_, index) => (
          <Typography key={index} variant="bodyMedium">
            Content row {index + 1}
          </Typography>
        ))}
      </ScrollView>
      <Toolbar colorStyle="vibrant" style={styles.overToolbar}>
        <IconButton
          variant="standard"
          icon="arrow-left"
          accessibilityLabel="Back"
          onPress={() => onAction('Back pressed.')}
        />
        <IconButton
          variant="standard"
          icon="share-variant-outline"
          accessibilityLabel="Share"
          onPress={() => onAction('Share pressed.')}
        />
        <IconButton
          variant="standard"
          icon="bookmark-outline"
          accessibilityLabel="Save"
          onPress={() => onAction('Save pressed.')}
        />
      </Toolbar>
    </View>
  )
}

function DockedToolbar({
  arrangement,
  colorStyle,
  insetSides,
  onAction,
}: {
  arrangement: ToolbarArrangement
  colorStyle: ToolbarColorStyle
  insetSides: boolean
  onAction: (message: string) => void
}) {
  return (
    <Toolbar
      variant="docked"
      arrangement={arrangement}
      colorStyle={colorStyle}
      insetSides={insetSides}
    >
      <IconButton
        variant="standard"
        icon="arrow-left"
        accessibilityLabel="Back"
        onPress={() => onAction('Back pressed.')}
      />
      <IconButton
        variant="standard"
        icon="share-variant-outline"
        accessibilityLabel="Share"
        onPress={() => onAction('Share pressed.')}
      />
      <IconButton
        variant="standard"
        icon="bookmark-outline"
        accessibilityLabel="Save"
        onPress={() => onAction('Save pressed.')}
      />
      <IconButton
        variant="standard"
        icon="dots-vertical"
        accessibilityLabel="More options"
        onPress={() => onAction('More options pressed.')}
      />
    </Toolbar>
  )
}

function HideOnScrollDemo({
  variant,
  onAction,
}: {
  variant: ToolbarVariant
  onAction: (message: string) => void
}) {
  const { scrollY, onScroll } = useScroll()
  const docked = variant === 'docked'
  const items = docked
    ? [
        { icon: 'magnify', label: 'Search' },
        { icon: 'filter-variant', label: 'Filter' },
        { icon: 'sort', label: 'Sort' },
        { icon: 'tune-variant', label: 'View options' },
      ]
    : [
        { icon: 'reply', label: 'Reply' },
        { icon: 'share-variant-outline', label: 'Forward' },
        { icon: 'archive-outline', label: 'Archive' },
      ]
  const buttons = items.map((item) => (
    <IconButton
      key={item.label}
      variant="standard"
      icon={item.icon}
      accessibilityLabel={item.label}
      onPress={() => onAction(`${item.label} pressed.`)}
    />
  ))

  return (
    <View style={styles.overFrame}>
      <Motion.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        nestedScrollEnabled
        contentContainerStyle={styles.overScrollContent}
      >
        {Array.from({ length: 16 }, (_, index) => (
          <Typography key={index} variant="bodyMedium">
            Message row {index + 1}
          </Typography>
        ))}
      </Motion.ScrollView>
      {docked ? (
        <Toolbar
          variant="docked"
          insetSides={false}
          scrollOffset={scrollY}
          style={styles.dockedHideToolbar}
        >
          {buttons}
        </Toolbar>
      ) : (
        <Toolbar scrollOffset={scrollY} style={styles.overToolbar}>
          {buttons}
        </Toolbar>
      )}
    </View>
  )
}

function FabDemo({ onAction }: { onAction: (message: string) => void }) {
  const [expanded, setExpanded] = useState(true)

  return (
    <Column gap="sm">
      <Toolbar
        expanded={expanded}
        fab={{
          icon: 'plus',
          accessibilityLabel: 'New message',
          onPress: () => onAction('New message pressed.'),
        }}
      >
        <IconButton
          variant="standard"
          icon="reply"
          accessibilityLabel="Reply"
          onPress={() => onAction('Reply pressed.')}
        />
        <IconButton
          variant="standard"
          icon="archive-outline"
          accessibilityLabel="Archive message"
          onPress={() => onAction('Archive message pressed.')}
        />
        <IconButton
          variant="standard"
          icon="delete-outline"
          accessibilityLabel="Delete message"
          onPress={() => onAction('Delete message pressed.')}
        />
      </Toolbar>
      <Button
        variant="tonal"
        style={styles.expandButton}
        onPress={() => setExpanded((current) => !current)}
      >
        {expanded ? 'Collapse toolbar' : 'Expand toolbar'}
      </Button>
    </Column>
  )
}

function ExpandDemo({ onAction }: { onAction: (message: string) => void }) {
  const [expanded, setExpanded] = useState(true)

  return (
    <Column gap="sm">
      <Toolbar
        expanded={expanded}
        leading={
          <IconButton
            variant="standard"
            icon="undo"
            accessibilityLabel="Undo"
            onPress={() => onAction('Undo pressed.')}
          />
        }
        trailing={
          <IconButton
            variant="standard"
            icon="dots-vertical"
            accessibilityLabel="More options"
            onPress={() => onAction('More options pressed.')}
          />
        }
      >
        <IconButton
          variant="standard"
          icon="pencil-outline"
          accessibilityLabel="Edit"
          onPress={() => onAction('Edit pressed.')}
        />
        <IconButton
          variant="standard"
          icon="crop"
          accessibilityLabel="Crop"
          onPress={() => onAction('Crop pressed.')}
        />
      </Toolbar>
      <Button
        variant="tonal"
        style={styles.expandButton}
        onPress={() => setExpanded((current) => !current)}
      >
        {expanded ? 'Collapse' : 'Expand'}
      </Button>
    </Column>
  )
}

function ToolbarScreenContent() {
  const theme = useTheme<MaterialTheme>()
  const [lastAction, setLastAction] = useState('Nothing pressed yet.')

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
        <Typography variant="bodyMedium">{lastAction}</Typography>

        <Column gap="sm">
          <Typography variant="titleMedium">Standard</Typography>
          <Typography variant="bodySmall" style={mutedText}>
            A 64dp pill on surfaceContainer. The format buttons are toggles: a
            selected one fills with secondaryContainer. The last button is
            disabled.
          </Typography>
          <FormatToolbar colorStyle="standard" onAction={setLastAction} />
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Vibrant</Typography>
          <Typography variant="bodySmall" style={mutedText}>
            primaryContainer, for more emphasis. A selected toggle fills with
            surfaceContainer.
          </Typography>
          <FormatToolbar colorStyle="vibrant" onAction={setLastAction} />
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Over the content</Typography>
          <Card variant="outlined">
            <Column gap="sm">
              <Column p="md">
                <Typography variant="bodySmall" style={mutedText}>
                  The toolbar floats 16dp above the bottom edge, centred. The
                  content ends with room for it.
                </Typography>
              </Column>
              <OverContentDemo onAction={setLastAction} />
            </Column>
          </Card>
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Vertical</Typography>
          <Card variant="outlined">
            <Column gap="sm">
              <Column p="md">
                <Typography variant="bodySmall" style={mutedText}>
                  A palette of tools in a column, 24dp from the end edge and
                  centred on the side. The tools are toggles: one is selected at
                  a time.
                </Typography>
              </Column>
              <VerticalDemo onAction={setLastAction} />
            </Column>
          </Card>
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Expand and collapse</Typography>
          <Typography variant="bodySmall" style={mutedText}>
            Undo and More options show only while the toolbar is expanded. The
            middle buttons always show.
          </Typography>
          <ExpandDemo onAction={setLastAction} />
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">With a FAB</Typography>
          <Typography variant="bodySmall" style={mutedText}>
            Collapsed, the toolbar closes toward the FAB, and the FAB grows from
            56dp to 80dp. The FAB keeps its place.
          </Typography>
          <FabDemo onAction={setLastAction} />
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Docked</Typography>
          <Card variant="outlined">
            <Column gap="sm">
              <Column p="md">
                <Typography variant="bodySmall" style={mutedText}>
                  A full-width 64dp bar for the bottom of a screen, with no
                  corner and no shadow. The items are spaced between. In a real
                  app shell, pass insetBottom to clear the home indicator.
                </Typography>
              </Column>
              <DockedToolbar
                arrangement="space-between"
                colorStyle="standard"
                insetSides={false}
                onAction={setLastAction}
              />
            </Column>
          </Card>
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">
            Docked, fixed and vibrant
          </Typography>
          <Card variant="outlined">
            <Column gap="sm">
              <Column p="md">
                <Typography variant="bodySmall" style={mutedText}>
                  arrangement=&quot;fixed&quot; centres the items 32dp apart.
                </Typography>
              </Column>
              <DockedToolbar
                arrangement="fixed"
                colorStyle="vibrant"
                insetSides={false}
                onAction={setLastAction}
              />
            </Column>
          </Card>
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Hide on scroll</Typography>
          <Card variant="outlined">
            <Column gap="sm">
              <Column p="md">
                <Typography variant="bodySmall" style={mutedText}>
                  Scroll the rows. The floating toolbar moves down by its size
                  and its 16dp offset while the content scrolls down, and comes
                  back while it scrolls up.
                </Typography>
              </Column>
              <HideOnScrollDemo variant="floating" onAction={setLastAction} />
            </Column>
          </Card>
          <Card variant="outlined">
            <Column gap="sm">
              <Column p="md">
                <Typography variant="bodySmall" style={mutedText}>
                  A docked toolbar moves down by its height.
                </Typography>
              </Column>
              <HideOnScrollDemo variant="docked" onAction={setLastAction} />
            </Column>
          </Card>
        </Column>

        <Column gap="sm">
          <Typography variant="titleMedium">Overrides</Typography>
          <Typography variant="bodySmall" style={mutedText}>
            containerColor and contentColor. A selected toggle keeps the
            selected colors of its color style.
          </Typography>
          <Toolbar
            containerColor={theme.colors.tertiaryContainer}
            contentColor={theme.colors.onTertiaryContainer}
          >
            <IconButton
              variant="standard"
              icon="undo"
              accessibilityLabel="Undo"
              onPress={() => setLastAction('Undo pressed.')}
            />
            <IconButton
              variant="standard"
              icon="redo"
              accessibilityLabel="Redo"
              onPress={() => setLastAction('Redo pressed.')}
            />
            <IconButton
              variant="standard"
              icon="eye-outline"
              accessibilityLabel="Preview"
              defaultSelected
            />
          </Toolbar>
        </Column>
        <ScreenNavFooter />
      </Container>
    </ScrollView>
  )
}

export function generateMetadata() {
  return catalogMetadata('/toolbar')
}

export default function ToolbarScreen() {
  return <ToolbarScreenContent />
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  overFrame: {
    height: 320,
    overflow: 'hidden',
  },
  // 16 of padding, the 64dp toolbar and its 16dp offset, so the last row
  // scrolls clear of it.
  overScrollContent: {
    padding: 16,
    paddingBottom: 96,
    rowGap: 16,
  },
  overToolbar: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
  },
  expandButton: {
    alignSelf: 'flex-start',
  },
  dockedHideToolbar: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
  },
  verticalScrollContent: {
    padding: 16,
    rowGap: 16,
  },
  // Puts the toolbar at the end edge. The layer takes no touches itself, so
  // the rows under it still scroll.
  verticalLayer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    pointerEvents: 'box-none',
  },
  verticalToolbar: {
    alignSelf: 'center',
  },
})
