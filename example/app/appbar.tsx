import { useTheme } from '@rootnative/core'
import { Motion, useScroll } from '@rootnative/inertia'
import {
  AppBar,
  Box,
  Column,
  Container,
  IconButton,
  Typography,
} from '@rootnative/material3'
import type {
  AppBarAction,
  AppBarColorScheme,
  AppBarVariant,
} from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { useRouter } from 'expo-router'
import { useMemo } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'

const variants: Array<{
  key: AppBarVariant
  label: string
  variant: AppBarVariant
  title: string
}> = [
  {
    key: 'small',
    label: 'Small',
    variant: 'small',
    title: 'Small App Bar',
  },
  {
    key: 'center-aligned',
    label: 'Center Aligned',
    variant: 'center-aligned',
    title: 'Centered App Bar',
  },
  {
    key: 'medium',
    label: 'Medium',
    variant: 'medium',
    title: 'Medium App Bar',
  },
  {
    key: 'large',
    label: 'Large',
    variant: 'large',
    title: 'Large App Bar',
  },
]

const colorSchemes: Array<{
  key: AppBarColorScheme
  label: string
}> = [
  { key: 'surface', label: 'Surface (default)' },
  { key: 'surfaceContainerLowest', label: 'Surface Container Lowest' },
  { key: 'surfaceContainerLow', label: 'Surface Container Low' },
  { key: 'surfaceContainer', label: 'Surface Container' },
  { key: 'surfaceContainerHigh', label: 'Surface Container High' },
  { key: 'surfaceContainerHighest', label: 'Surface Container Highest' },
  { key: 'primary', label: 'Primary' },
  { key: 'primaryContainer', label: 'Primary Container' },
]

const longTitle = 'Very Long App Bar Title That Should Truncate Properly'
const actions: AppBarAction[] = [
  {
    icon: 'magnify',
    accessibilityLabel: 'Search',
  },
  {
    icon: 'dots-vertical',
    accessibilityLabel: 'More options',
  },
]

function CollapseDemo({
  variant,
  subtitle,
}: {
  variant: 'medium' | 'large'
  subtitle?: string
}) {
  const { scrollY, onScroll } = useScroll()

  return (
    <>
      <AppBar
        titleLevel={3}
        title={variant === 'large' ? 'Large App Bar' : 'Medium App Bar'}
        subtitle={subtitle}
        variant={variant}
        canGoBack
        actions={actions}
        scrollOffset={scrollY}
      />
      <Motion.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        nestedScrollEnabled
        style={styles.collapseScroll}
        contentContainerStyle={styles.collapseScrollContent}
      >
        {Array.from({ length: 16 }, (_, index) => (
          <Typography key={index} variant="bodyMedium">
            Scroll content row {index + 1}
          </Typography>
        ))}
      </Motion.ScrollView>
    </>
  )
}

export function generateMetadata() {
  return catalogMetadata('/appbar')
}

export default function AppBarScreen() {
  const router = useRouter()
  const theme = useTheme<MaterialTheme>()
  const previewStyle = useMemo(
    () => ({
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      borderRadius: theme.shape.cornerMedium,
      overflow: 'hidden' as const,
    }),
    [theme.colors.outlineVariant, theme.shape.cornerMedium],
  )

  return (
    <ScrollView style={styles.container}>
      <Container width="expanded" p="lg" gap={20}>
        <ScreenIntro />
        <Column gap="sm">
          <Typography variant="titleSmall">Variants</Typography>
          <Column gap="md">
            {variants.map((item) => (
              <Column key={`base-${item.key}`} gap="sm">
                <Typography variant="labelMedium">{item.label}</Typography>
                <Box style={previewStyle}>
                  <AppBar
                    titleLevel={3}
                    title={item.title}
                    variant={item.variant}
                    actions={actions}
                  />
                </Box>
              </Column>
            ))}
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">With Back Button</Typography>
          <Column gap="md">
            {variants.map((item) => (
              <Column key={`back-${item.key}`} gap="sm">
                <Typography variant="labelMedium">{item.label}</Typography>
                <Box style={previewStyle}>
                  <AppBar
                    titleLevel={3}
                    title={item.title}
                    variant={item.variant}
                    canGoBack
                    actions={actions}
                    onBackPress={() => router.back()}
                  />
                </Box>
              </Column>
            ))}
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">With Subtitle</Typography>
          <Typography variant="bodySmall">
            One line under the title. Medium and large bars grow to hold it.
          </Typography>
          <Column gap="md">
            {variants.map((item) => (
              <Column key={`subtitle-${item.key}`} gap="sm">
                <Typography variant="labelMedium">{item.label}</Typography>
                <Box style={previewStyle}>
                  <AppBar
                    titleLevel={3}
                    title={item.title}
                    subtitle="Supporting text"
                    variant={item.variant}
                    canGoBack
                    actions={actions}
                    onBackPress={() => router.back()}
                  />
                </Box>
              </Column>
            ))}
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Close Button</Typography>
          <Typography variant="bodySmall">
            navigationIcon=&quot;close&quot; for a modal. The second bar passes
            an IconButton to leading and trailing; both sit on the title line.
          </Typography>
          <Column gap="md">
            <Box style={previewStyle}>
              <AppBar
                titleLevel={3}
                title="About"
                canGoBack
                navigationIcon="close"
                onBackPress={() => router.back()}
              />
            </Box>
            <Box style={previewStyle}>
              <AppBar
                titleLevel={3}
                title="About"
                leading={
                  <IconButton
                    icon="close"
                    variant="standard"
                    accessibilityLabel="Close"
                    onPress={() => router.back()}
                  />
                }
                trailing={
                  <IconButton
                    icon="share-variant"
                    variant="standard"
                    accessibilityLabel="Share"
                  />
                }
              />
            </Box>
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Elevated</Typography>
          <Column gap="md">
            {variants.map((item) => (
              <Column key={`elevated-${item.key}`} gap="sm">
                <Typography variant="labelMedium">{item.label}</Typography>
                <Box style={previewStyle}>
                  <AppBar
                    titleLevel={3}
                    title={item.title}
                    variant={item.variant}
                    elevated
                    canGoBack
                    actions={actions}
                    onBackPress={() => router.back()}
                  />
                </Box>
              </Column>
            ))}
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Collapse on Scroll</Typography>
          <Typography variant="bodySmall">
            Medium and large bars collapse to the small form as the content
            scrolls, driven by `scrollOffset` from inertia&apos;s useScroll().
          </Typography>
          <Column gap="md">
            {(['medium', 'large'] as const).map((variant) => (
              <Column key={`collapse-${variant}`} gap="sm">
                <Typography variant="labelMedium">
                  {variant === 'large' ? 'Large' : 'Medium'}
                </Typography>
                <Box style={[previewStyle, styles.collapseFrame]}>
                  <CollapseDemo variant={variant} />
                </Box>
              </Column>
            ))}
            {(['medium', 'large'] as const).map((variant) => (
              <Column key={`collapse-subtitle-${variant}`} gap="sm">
                <Typography variant="labelMedium">
                  {variant === 'large' ? 'Large' : 'Medium'} with subtitle
                </Typography>
                <Box style={[previewStyle, styles.collapseFrame]}>
                  <CollapseDemo variant={variant} subtitle="Supporting text" />
                </Box>
              </Column>
            ))}
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Color Schemes</Typography>
          <Column gap="md">
            {colorSchemes.map((scheme) => (
              <Column key={scheme.key} gap="sm">
                <Typography variant="labelMedium">{scheme.label}</Typography>
                <Box style={previewStyle}>
                  <AppBar
                    titleLevel={3}
                    title={scheme.label}
                    colorScheme={scheme.key}
                    canGoBack
                    actions={actions}
                    onBackPress={() => router.back()}
                  />
                </Box>
              </Column>
            ))}
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Custom Title Style</Typography>
          <Typography variant="bodySmall">
            titleStyle merges over the variant&apos;s type scale — the back
            button and actions are unaffected.
          </Typography>
          <Column gap="md">
            <Box style={previewStyle}>
              <AppBar
                titleLevel={3}
                title="Rootnative"
                canGoBack
                actions={actions}
                onBackPress={() => router.back()}
                titleStyle={styles.brandTitle}
              />
            </Box>
            <Box style={previewStyle}>
              <AppBar
                titleLevel={3}
                title="Rootnative"
                variant="large"
                canGoBack
                actions={actions}
                onBackPress={() => router.back()}
                titleStyle={styles.brandTitle}
              />
            </Box>
          </Column>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Long Title</Typography>
          <Column gap="md">
            {variants.map((item) => (
              <Column key={`long-${item.key}`} gap="sm">
                <Typography variant="labelMedium">{item.label}</Typography>
                <Box style={previewStyle}>
                  <AppBar
                    titleLevel={3}
                    title={longTitle}
                    variant={item.variant}
                    canGoBack
                    actions={actions}
                    onBackPress={() => router.back()}
                  />
                </Box>
              </Column>
            ))}
          </Column>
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
  brandTitle: {
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  collapseFrame: {
    height: 320,
  },
  collapseScroll: {
    flex: 1,
  },
  collapseScrollContent: {
    padding: 16,
    rowGap: 16,
  },
})
