import { ThemeProvider, useTheme } from '@rootnative/core'
import {
  Box,
  Button,
  Card,
  Chip,
  Column,
  Container,
  Grid,
  Row,
  Switch,
  Typography,
} from '@rootnative/material3'
import {
  isDynamicColorAvailable,
  useDynamicTheme,
} from '@rootnative/material3/dynamic-color'
import {
  darkTheme,
  lightTheme,
  type Colors,
  type MaterialTheme,
} from '@rootnative/material3/theme'
import { useMemo, useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'

const FALLBACK = { light: lightTheme, dark: darkTheme }

type Role = keyof Colors

// Each container role with the role of the content on it.
const SWATCHES: [Role, Role][] = [
  ['primary', 'onPrimary'],
  ['primaryContainer', 'onPrimaryContainer'],
  ['secondary', 'onSecondary'],
  ['secondaryContainer', 'onSecondaryContainer'],
  ['tertiary', 'onTertiary'],
  ['tertiaryContainer', 'onTertiaryContainer'],
  ['surface', 'onSurface'],
  ['surfaceContainer', 'onSurface'],
  ['surfaceContainerHighest', 'onSurface'],
  ['inverseSurface', 'inverseOnSurface'],
  ['error', 'onError'],
  ['errorContainer', 'onErrorContainer'],
]

function Swatch({ role, onRole }: { role: Role; onRole: Role }) {
  const { colors } = useTheme<MaterialTheme>()
  const boxStyle = useMemo(
    () => [
      styles.swatch,
      { backgroundColor: colors[role], borderColor: colors.outlineVariant },
    ],
    [colors, role],
  )

  return (
    <Box p="sm" style={boxStyle} testID={`swatch-${role}`}>
      <Typography variant="labelMedium" color={colors[onRole]}>
        {role}
      </Typography>
      <Typography variant="bodySmall" color={colors[onRole]}>
        {colors[role]}
      </Typography>
    </Box>
  )
}

function Preview() {
  const { colors } = useTheme<MaterialTheme>()
  const [checked, setChecked] = useState(true)
  const surfaceStyle = useMemo(
    () => [styles.preview, { backgroundColor: colors.surface }],
    [colors],
  )

  return (
    <Column gap="lg" p="md" style={surfaceStyle}>
      <Card variant="filled">
        <Card.Content>
          <Column gap="md">
            <Typography variant="titleMedium">Components</Typography>
            <Row gap="sm" wrap align="center">
              <Button variant="filled">Filled</Button>
              <Button variant="tonal">Tonal</Button>
              <Button variant="outlined">Outlined</Button>
            </Row>
            <Row gap="sm" wrap align="center">
              <Chip leadingIcon="palette">Chip</Chip>
              <Switch
                value={checked}
                onValueChange={setChecked}
                accessibilityLabel="Sample switch"
              />
            </Row>
          </Column>
        </Card.Content>
      </Card>
      <Grid columns={2} gap="sm">
        {SWATCHES.map(([role, onRole]) => (
          <Swatch key={role} role={role} onRole={onRole} />
        ))}
      </Grid>
    </Column>
  )
}

export function generateMetadata() {
  return catalogMetadata('/dynamic-color')
}

export default function DynamicColorScreen() {
  const { colors } = useTheme<MaterialTheme>()
  const theme = useDynamicTheme(FALLBACK)
  const available = isDynamicColorAvailable()
  const noteStyle = useMemo(
    () => [styles.note, { backgroundColor: colors.tertiaryContainer }],
    [colors],
  )

  return (
    <ScrollView style={styles.container}>
      <Container width="expanded" p="md" gap="lg" pb={40}>
        <ScreenIntro />
        <Box p="md" style={noteStyle}>
          <Typography
            variant="bodyMedium"
            color={colors.onTertiaryContainer}
            testID="dynamic-color-status"
          >
            {available
              ? 'This device has a system color palette. The preview uses it, and follows a change that you make in the settings of the device.'
              : 'This device has no system color palette, so the preview shows the colors of the theme. Android 12 and later have one.'}
          </Typography>
        </Box>
        {/* A nested pair follows the mode of the root provider. */}
        <ThemeProvider theme={theme}>
          <Preview />
        </ThemeProvider>
        <ScreenNavFooter />
      </Container>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  note: {
    borderRadius: 12,
  },
  preview: {
    borderRadius: 16,
  },
  swatch: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 64,
  },
})
