import { useTheme } from '@rootnative/core'
import {
  Column,
  Container,
  Divider,
  List,
  ListItem,
  Row,
  Typography,
} from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { useMemo } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'

export function generateMetadata() {
  return catalogMetadata('/divider')
}

export default function DividerScreen() {
  const theme = useTheme<MaterialTheme>()

  const scrollStyle = useMemo(
    () => [styles.scroll, { backgroundColor: theme.colors.surface }],
    [theme],
  )
  const surfaceBlock = useMemo(
    () => [
      styles.block,
      { backgroundColor: theme.colors.surfaceContainerHighest },
    ],
    [theme],
  )
  const mutedText = useMemo(
    () => ({ color: theme.colors.onSurfaceVariant }),
    [theme],
  )
  const listSurface = useMemo(
    () => [
      styles.listSurface,
      { backgroundColor: theme.colors.surfaceContainerLow },
    ],
    [theme],
  )

  return (
    <ScrollView contentContainerStyle={scrollStyle}>
      <Container width="expanded" p="lg" gap="xl">
        <ScreenIntro />
        {/* Horizontal */}
        <Column gap="sm">
          <Typography variant="titleMedium">Horizontal</Typography>
          <Typography variant="bodySmall" style={mutedText}>
            Full-bleed 1dp rule in `outlineVariant`.
          </Typography>
          <Divider />
        </Column>

        {/* Insets */}
        <Column gap="sm">
          <Typography variant="titleMedium">Insets</Typography>
          <Typography variant="bodySmall" style={mutedText}>
            `insetStart` insets the leading edge, `insetEnd` the trailing edge.
            Both accept a number in dp; `insetStart` also accepts `true` for the
            MD3 list inset (56dp).
          </Typography>
          <Column gap="md">
            <Column gap="xs">
              <Typography variant="labelSmall" style={mutedText}>
                insetStart
              </Typography>
              <Divider insetStart />
            </Column>
            <Column gap="xs">
              <Typography variant="labelSmall" style={mutedText}>
                {'insetStart={16}'}
              </Typography>
              <Divider insetStart={16} />
            </Column>
            <Column gap="xs">
              <Typography variant="labelSmall" style={mutedText}>
                {'insetStart={16} insetEnd={16}'}
              </Typography>
              <Divider insetStart={16} insetEnd={16} />
            </Column>
          </Column>
        </Column>

        {/* Vertical */}
        <Column gap="sm">
          <Typography variant="titleMedium">Vertical</Typography>
          <Typography variant="bodySmall" style={mutedText}>
            Stretches to the height of its row, so the parent controls the
            length.
          </Typography>
          <Row align="center" style={styles.verticalRow}>
            <View style={surfaceBlock} />
            <Divider orientation="vertical" />
            <View style={surfaceBlock} />
            <Divider orientation="vertical" insetStart={8} insetEnd={8} />
            <View style={surfaceBlock} />
          </Row>
        </Column>

        {/* Thickness */}
        <Column gap="sm">
          <Typography variant="titleMedium">Thickness</Typography>
          <Column gap="md">
            <Divider />
            <Divider thickness={2} />
            <Divider thickness={4} />
          </Column>
        </Column>

        {/* Color override */}
        <Column gap="sm">
          <Typography variant="titleMedium">Color override</Typography>
          <Column gap="md">
            <Divider containerColor={theme.colors.primary} thickness={2} />
            <Divider containerColor={theme.colors.error} thickness={2} />
            <Divider containerColor={theme.colors.outline} thickness={2} />
          </Column>
        </Column>

        {/* In a list */}
        <Column gap="sm">
          <Typography variant="titleMedium">Separating list items</Typography>
          <View style={listSurface}>
            <List>
              <ListItem headlineText="Photos" supportingText="248 items" />
              <Divider insetStart />
              <ListItem headlineText="Videos" supportingText="12 items" />
              <Divider insetStart />
              <ListItem headlineText="Documents" supportingText="61 items" />
            </List>
          </View>
        </Column>
        <ScreenNavFooter />
      </Container>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  verticalRow: {
    height: 56,
  },
  block: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    marginHorizontal: 12,
  },
  listSurface: {
    borderRadius: 12,
    overflow: 'hidden',
  },
})
