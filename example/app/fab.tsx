import {
  Button,
  Column,
  Container,
  FAB,
  Row,
  Typography,
} from '@rootnative/components'
import { useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'

const variants = [
  { label: 'Primary', value: 'primary' },
  { label: 'Secondary', value: 'secondary' },
  { label: 'Tertiary', value: 'tertiary' },
  { label: 'Surface', value: 'surface' },
] as const

const sizes = [
  { label: 'Small', value: 'small' },
  { label: 'Baseline', value: 'baseline' },
  { label: 'Medium', value: 'medium' },
  { label: 'Large', value: 'large' },
] as const

export function generateMetadata() {
  return catalogMetadata('/fab')
}

export default function FABScreen() {
  const [expanded, setExpanded] = useState(true)
  return (
    <ScrollView style={styles.container}>
      <Container width="expanded" p="lg" gap={20}>
        <ScreenIntro />
        <Column gap="sm">
          <Typography variant="titleSmall">Variants</Typography>
          <Row gap="lg" wrap>
            {variants.map((option) => (
              <Column key={option.value} align="center" gap="xs">
                <FAB
                  icon="plus"
                  variant={option.value}
                  accessibilityLabel={`${option.label} FAB`}
                />
                <Typography variant="labelSmall">{option.label}</Typography>
              </Column>
            ))}
          </Row>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Sizes</Typography>
          <Row gap="lg" align="center">
            {sizes.map((option) => (
              <Column key={option.value} align="center" gap="xs">
                <FAB
                  icon="plus"
                  size={option.value}
                  accessibilityLabel={`${option.label} FAB`}
                />
                <Typography variant="labelSmall">{option.label}</Typography>
              </Column>
            ))}
          </Row>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Extended</Typography>
          <Column gap="md" align="flex-start">
            <FAB icon="plus" label="Compose" />
            <FAB
              icon="map-marker-outline"
              label="Add location"
              variant="tertiary"
            />
            <FAB icon="pencil-outline" label="Edit" variant="surface" />
            <FAB icon="share-variant-outline" label="Share" size="medium" />
            <FAB
              icon="calendar-plus"
              label="New event"
              size="large"
              variant="secondary"
            />
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Collapse</Typography>
          <Column gap="md" align="flex-start">
            <Button
              variant="tonal"
              onPress={() => setExpanded((current) => !current)}
            >
              {expanded ? 'Collapse' : 'Expand'}
            </Button>
            <FAB icon="reply" label="Reply" expanded={expanded} />
            <FAB
              icon="navigation-variant-outline"
              label="Start trip"
              variant="tertiary"
              expanded={expanded}
            />
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Custom Colors</Typography>
          <Row gap="md" align="center">
            <FAB
              icon="heart"
              containerColor="#B00020"
              contentColor="#FFFFFF"
              accessibilityLabel="Favorite"
            />
            <FAB
              icon="star"
              label="Star"
              containerColor="#FFB300"
              contentColor="#1F1300"
            />
          </Row>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Disabled</Typography>
          <Row gap="md" align="center">
            <FAB icon="plus" disabled accessibilityLabel="Add" />
            <FAB icon="plus" label="Compose" disabled />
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
})
