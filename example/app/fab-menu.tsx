import { useTheme } from '@rootnative/core'
import {
  Box,
  Column,
  Container,
  FABMenu,
  Row,
  Switch,
  Typography,
} from '@rootnative/material3'
import type { FABMenuSize, FABMenuVariant } from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'

const variants: { label: string; value: FABMenuVariant }[] = [
  { label: 'Primary', value: 'primary' },
  { label: 'Secondary', value: 'secondary' },
  { label: 'Tertiary', value: 'tertiary' },
]

const sizes: { label: string; value: FABMenuSize }[] = [
  { label: 'Baseline', value: 'baseline' },
  { label: 'Medium', value: 'medium' },
  { label: 'Large', value: 'large' },
]

const messageActions = [
  { icon: 'reply', label: 'Reply' },
  { icon: 'reply-all', label: 'Reply all' },
  { icon: 'share', label: 'Forward' },
  { icon: 'archive-outline', label: 'Archive' },
]

export function generateMetadata() {
  return catalogMetadata('/fab-menu')
}

/** Stands in for a screen, with the menu at its bottom corner. */
function Frame({
  children,
  tall = false,
  align = 'end',
}: {
  children: ReactNode
  tall?: boolean
  align?: 'start' | 'end'
}) {
  const theme = useTheme<MaterialTheme>()
  const style = useMemo(
    () => [
      styles.frame,
      tall ? styles.frameTall : styles.frameShort,
      align === 'end' ? styles.frameEnd : styles.frameStart,
      { backgroundColor: theme.colors.surfaceContainerLow },
    ],
    [tall, align, theme.colors.surfaceContainerLow],
  )
  return <View style={style}>{children}</View>
}

export default function FABMenuScreen() {
  const [open, setOpen] = useState(false)
  const [lastAction, setLastAction] = useState('nothing yet')

  return (
    <ScrollView style={styles.container}>
      <Container width="expanded" p="lg" gap="lg">
        <ScreenIntro />

        <Column gap="sm">
          <Typography variant="titleSmall">Actions of a screen</Typography>
          <Typography variant="bodySmall" style={styles.muted}>
            Last action: {lastAction}
          </Typography>
          <Row gap="sm" align="center">
            <Switch
              value={open}
              onValueChange={setOpen}
              accessibilityLabel="Open the message actions"
            />
            <Typography variant="bodyMedium">Open</Typography>
          </Row>
          <Frame tall>
            <FABMenu
              icon="pencil-outline"
              accessibilityLabel="Message actions"
              open={open}
              onOpenChange={setOpen}
            >
              {messageActions.map((action) => (
                <FABMenu.Item
                  key={action.label}
                  icon={action.icon}
                  label={action.label}
                  onPress={() => setLastAction(action.label)}
                />
              ))}
            </FABMenu>
          </Frame>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Variants</Typography>
          <Row gap="md" wrap>
            {variants.map((option) => (
              <Box key={option.value} style={styles.cell}>
                <Typography variant="labelSmall" style={styles.muted}>
                  {option.label}
                </Typography>
                <Frame>
                  <FABMenu
                    icon="plus"
                    variant={option.value}
                    accessibilityLabel={`${option.label} actions`}
                  >
                    <FABMenu.Item icon="image-outline" label="Photo" />
                    <FABMenu.Item icon="file-outline" label="File" />
                  </FABMenu>
                </Frame>
              </Box>
            ))}
          </Row>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Sizes</Typography>
          <Typography variant="bodySmall" style={styles.muted}>
            Each size changes to the same 56dp close button.
          </Typography>
          <Row gap="md" wrap>
            {sizes.map((option) => (
              <Box key={option.value} style={styles.cell}>
                <Typography variant="labelSmall" style={styles.muted}>
                  {option.label}
                </Typography>
                <Frame>
                  <FABMenu
                    icon="plus"
                    size={option.value}
                    variant="secondary"
                    accessibilityLabel={`${option.label} size actions`}
                  >
                    <FABMenu.Item icon="image-outline" label="Photo" />
                    <FABMenu.Item icon="file-outline" label="File" />
                  </FABMenu>
                </Frame>
              </Box>
            ))}
          </Row>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Start edge</Typography>
          <Frame align="start">
            <FABMenu
              icon="plus"
              align="start"
              variant="tertiary"
              accessibilityLabel="Start actions"
            >
              <FABMenu.Item icon="image-outline" label="Photo" />
              <FABMenu.Item icon="file-outline" label="File" />
            </FABMenu>
          </Frame>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Custom colors</Typography>
          <Frame>
            <FABMenu
              icon="palette-outline"
              accessibilityLabel="Theme actions"
              containerColor="#4A148C"
              contentColor="#FFFFFF"
            >
              <FABMenu.Item
                icon="brush-outline"
                label="Paint"
                containerColor="#E8DEF8"
                contentColor="#4A148C"
              />
              <FABMenu.Item
                icon="eraser"
                label="Erase"
                containerColor="#E8DEF8"
                contentColor="#4A148C"
              />
            </FABMenu>
          </Frame>
        </Column>
        <ScreenNavFooter />
      </Container>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  muted: {
    opacity: 0.7,
  },
  cell: {
    flexGrow: 1,
    flexBasis: 220,
    gap: 4,
  },
  frame: {
    borderRadius: 16,
    padding: 16,
    justifyContent: 'flex-end',
  },
  frameTall: {
    height: 360,
  },
  frameShort: {
    height: 264,
  },
  frameStart: {
    alignItems: 'flex-start',
  },
  frameEnd: {
    alignItems: 'flex-end',
  },
})
