import { useTheme } from '@rootnative/core'
import {
  Box,
  Column,
  Container,
  Grid,
  Row,
  Typography,
} from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { ScrollView, StyleSheet } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'

function Swatch({ label, wide }: { label: string; wide?: boolean }) {
  const { colors } = useTheme<MaterialTheme>()
  return (
    <Box
      p="sm"
      align="center"
      justify="center"
      style={[
        styles.swatch,
        wide ? styles.swatchWide : null,
        { backgroundColor: colors.primaryContainer },
      ]}
    >
      <Typography variant="labelSmall">{label}</Typography>
    </Box>
  )
}

export function generateMetadata() {
  return catalogMetadata('/layout')
}

export default function LayoutScreen() {
  const { colors } = useTheme<MaterialTheme>()

  return (
    <ScrollView style={styles.container}>
      <Container width="expanded" p="lg" gap={20}>
        <ScreenIntro />
        <Column gap="sm">
          <Typography variant="titleSmall">
            Box — Spacing &amp; Background
          </Typography>
          <Box p="lg" bg={colors.secondaryContainer} style={styles.rounded}>
            <Typography variant="bodyMedium">
              Box with large padding and themed background.
            </Typography>
          </Box>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">
            Box — Directional Padding (pt / pb / ps / pe)
          </Typography>
          <Box
            pt="xs"
            pb="lg"
            ps="xl"
            pe="xs"
            bg={colors.tertiaryContainer}
            style={styles.rounded}
          >
            <Box p="sm" bg={colors.surface} style={styles.rounded}>
              <Typography variant="bodySmall">
                pt=xs · pb=lg · ps=xl · pe=xs — start/end are logical, so they
                flip when you toggle RTL from the app bar.
              </Typography>
            </Box>
          </Box>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">
            Box — Margins (mx / my / mt / mb / ms / me)
          </Typography>
          <Box bg={colors.surfaceVariant} style={styles.rounded}>
            <Box
              mx="lg"
              my="sm"
              p="sm"
              bg={colors.primaryContainer}
              style={styles.rounded}
            >
              <Typography variant="labelSmall">mx=lg · my=sm</Typography>
            </Box>
            <Box
              mt="xs"
              mb="lg"
              ms="xl"
              me="sm"
              p="sm"
              bg={colors.secondaryContainer}
              style={styles.rounded}
            >
              <Typography variant="labelSmall">
                mt=xs · mb=lg · ms=xl · me=sm
              </Typography>
            </Box>
          </Box>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Row</Typography>
          <Row gap="sm">
            <Swatch label="A" />
            <Swatch label="B" />
            <Swatch label="C" />
          </Row>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">
            Row — rowGap vs columnGap
          </Typography>
          <Typography variant="bodySmall">
            Tight columnGap, generous rowGap — visible once the items wrap.
          </Typography>
          <Row wrap rowGap="lg" columnGap="xs">
            <Swatch wide label="1" />
            <Swatch wide label="2" />
            <Swatch wide label="3" />
            <Swatch wide label="4" />
            <Swatch wide label="5" />
            <Swatch wide label="6" />
          </Row>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Row — Inverted</Typography>
          <Typography variant="bodySmall">
            Source order is A, B, C — inverted renders it C, B, A.
          </Typography>
          <Row gap="sm" inverted>
            <Swatch label="A" />
            <Swatch label="B" />
            <Swatch label="C" />
          </Row>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Row — Space Between</Typography>
          <Row gap="sm" justify="space-between">
            <Swatch label="Start" />
            <Swatch label="End" />
          </Row>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Column</Typography>
          <Column gap="sm">
            <Swatch label="1" />
            <Swatch label="2" />
            <Swatch label="3" />
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Column — Inverted</Typography>
          <Typography variant="bodySmall">
            Source order is 1, 2, 3 — inverted stacks it bottom-up.
          </Typography>
          <Column gap="sm" inverted>
            <Swatch label="1" />
            <Swatch label="2" />
            <Swatch label="3" />
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Grid — 3 Columns</Typography>
          <Grid columns={3} gap="sm">
            <Swatch label="1" />
            <Swatch label="2" />
            <Swatch label="3" />
            <Swatch label="4" />
            <Swatch label="5" />
            <Swatch label="6" />
          </Grid>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Grid — 2 Columns</Typography>
          <Grid columns={2} gap="sm">
            <Swatch label="A" />
            <Swatch label="B" />
            <Swatch label="C" />
            <Swatch label="D" />
          </Grid>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">
            Grid — Responsive Columns
          </Typography>
          <Grid columns={{ compact: 2, medium: 3, expanded: 4 }} gap="sm">
            <Swatch label="1" />
            <Swatch label="2" />
            <Swatch label="3" />
            <Swatch label="4" />
          </Grid>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Grid — Spanning Cells</Typography>
          <Grid columns={12} gap="sm">
            <Grid.Cell span={8}>
              <Swatch label="span 8" />
            </Grid.Cell>
            <Grid.Cell span={4}>
              <Swatch label="span 4" />
            </Grid.Cell>
            <Grid.Cell span={{ compact: 12, medium: 6 }}>
              <Swatch label="12 → 6" />
            </Grid.Cell>
          </Grid>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Container</Typography>
          <Typography variant="bodySmall" color={colors.onSurfaceVariant}>
            This screen sits in a Container with the expanded width, so the
            column stops at 840dp on a wide window. A style can narrow one
            Container further.
          </Typography>
          <Container
            p="sm"
            gap="sm"
            bg={colors.surfaceVariant}
            style={[styles.rounded, styles.narrowContainer]}
          >
            <Row gap="sm">
              <Swatch label="centred" wide />
              <Swatch label="320dp" wide />
            </Row>
          </Container>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Nested Layout</Typography>
          <Column
            gap="sm"
            p="md"
            bg={colors.surfaceVariant}
            style={styles.rounded}
          >
            <Row gap="sm" justify="space-between" align="center">
              <Typography variant="titleMedium">Header</Typography>
              <Swatch label="Icon" />
            </Row>
            <Grid columns={3} gap="sm">
              <Swatch label="1" />
              <Swatch label="2" />
              <Swatch label="3" />
            </Grid>
          </Column>
        </Column>
        <ScreenNavFooter />
      </Container>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  narrowContainer: {
    maxWidth: 320,
  },
  container: {
    flex: 1,
  },
  swatch: {
    borderRadius: 8,
    minHeight: 48,
  },
  swatchWide: {
    minWidth: 96,
  },
  rounded: {
    borderRadius: 12,
  },
})
