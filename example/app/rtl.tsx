import { useTheme } from '@rootnative/core'
import {
  Box,
  Button,
  Chip,
  Column,
  Container,
  Grid,
  Icon,
  List,
  ListDivider,
  ListItem,
  Row,
  Switch,
  TextField,
  Typography,
} from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { isRTLDirection } from '@rootnative/utils'
import { ScrollView, StyleSheet } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'
import { useHydrated } from '../src/use-hydrated'

function SectionTitle({ children }: { children: string }) {
  const { colors } = useTheme<MaterialTheme>()
  return (
    <Typography
      variant="labelLarge"
      style={[styles.sectionTitle, { color: colors.primary }]}
    >
      {children}
    </Typography>
  )
}

function DemoIcon({ name }: { name: string }) {
  const { colors } = useTheme<MaterialTheme>()
  return <Icon source={name} size={24} color={colors.onSurfaceVariant} />
}

function Cell({ label }: { label: string }) {
  const { colors } = useTheme<MaterialTheme>()
  return (
    <Box
      align="center"
      justify="center"
      p="sm"
      style={[styles.cell, { backgroundColor: colors.primaryContainer }]}
    >
      <Typography variant="labelMedium">{label}</Typography>
    </Box>
  )
}

export function generateMetadata() {
  return catalogMetadata('/rtl')
}

export default function RTLScreen() {
  const { colors } = useTheme<MaterialTheme>()
  // The export server renders LTR, so the hydration render must do the same.
  const hydrated = useHydrated()
  const direction = hydrated && isRTLDirection() ? 'RTL' : 'LTR'

  return (
    <ScrollView style={styles.container}>
      <Container width="expanded" p="md" gap={12} pb={40}>
        <ScreenIntro />
        <Box
          p="md"
          style={[styles.badge, { backgroundColor: colors.tertiaryContainer }]}
        >
          <Typography
            variant="bodyMedium"
            style={{ color: colors.onTertiaryContainer }}
          >
            Current direction:{' '}
            <Typography variant="labelLarge">{direction}</Typography>
            {'\n'}Use the pilcrow icon in the AppBar to toggle RTL.
          </Typography>
        </Box>

        <SectionTitle>Grid (3 columns)</SectionTitle>
        <Grid columns={3} gap="sm">
          <Cell label="1" />
          <Cell label="2" />
          <Cell label="3" />
          <Cell label="4" />
          <Cell label="5" />
          <Cell label="6" />
        </Grid>

        <SectionTitle>Grid (2 columns)</SectionTitle>
        <Grid columns={2} gap="md">
          <Cell label="A" />
          <Cell label="B" />
          <Cell label="C" />
          <Cell label="D" />
        </Grid>

        <SectionTitle>Row — leading / trailing icons</SectionTitle>
        <Column gap="sm">
          <Button variant="filled" leadingIcon="arrow-right">
            Leading icon
          </Button>
          <Button variant="outlined" trailingIcon="arrow-left">
            Trailing icon
          </Button>
        </Column>

        <SectionTitle>Chips</SectionTitle>
        <Row gap="sm" wrap>
          <Chip leadingIcon="check">Selected</Chip>
          <Chip leadingIcon="close">Dismiss</Chip>
          <Chip>No icon</Chip>
        </Row>

        <SectionTitle>TextField</SectionTitle>
        <Column gap="sm">
          <TextField label="Filled (label animates from start)" />
          <TextField
            variant="outlined"
            label="Outlined"
            leadingIcon="magnify"
          />
          <TextField
            variant="outlined"
            label="With both icons"
            leadingIcon="magnify"
            trailingIcon="close"
          />
        </Column>

        <SectionTitle>List — leading &amp; trailing content</SectionTitle>
        <List>
          <ListItem
            headlineText="Leading icon"
            leadingContent={<DemoIcon name="account-circle" />}
            trailingSupportingText="Detail"
          />
          <ListItem
            headlineText="Leading icon + trailing icon"
            leadingContent={<DemoIcon name="bell-outline" />}
            trailingContent={<DemoIcon name="chevron-right" />}
          />
          <ListItem
            headlineText="Inset divider below"
            leadingContent={<DemoIcon name="folder-outline" />}
          />
          <ListDivider insetStart />
          <ListItem
            headlineText="Last item"
            leadingContent={<DemoIcon name="star-outline" />}
          />
        </List>

        <SectionTitle>Switch</SectionTitle>
        <Column gap="sm">
          <Row gap="md" align="center">
            <Switch value={true} onValueChange={() => {}} />
            <Typography variant="bodyMedium">On</Typography>
          </Row>
          <Row gap="md" align="center">
            <Switch value={false} onValueChange={() => {}} />
            <Typography variant="bodyMedium">Off</Typography>
          </Row>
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
  badge: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 4,
  },
  sectionTitle: {
    marginTop: 8,
  },
  cell: {
    borderRadius: 8,
    minHeight: 48,
  },
})
