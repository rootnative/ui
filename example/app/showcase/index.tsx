import { useTheme } from '@rootnative/core'
import { Card, Column, Container, Typography } from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import type { PageMeta } from '@rootnative/seo'
import { PageHead } from '@rootnative/seo/expo-router'
import { Link } from 'expo-router'
import { useMemo } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { firstPaint } from '../../src/first-paint'
import { pageMetadata } from '../../src/metadata'
import { SHOWCASE_PATH, showcaseEntries } from '../../src/showcase'

const DESCRIPTION =
  'Patterns built from several components, one page each. The pages come from a seeded list through generateStaticParams.'

const SHOWCASE_META: PageMeta = {
  title: 'Showcase',
  description: DESCRIPTION,
  url: SHOWCASE_PATH,
}

export function generateMetadata() {
  return pageMetadata(SHOWCASE_META)
}

export default function ShowcaseListScreen() {
  const theme = useTheme<MaterialTheme>()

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
      <PageHead {...SHOWCASE_META} />
      <Container width="expanded" p="lg" gap="lg">
        <Column gap="xs">
          <Typography
            {...firstPaint('title')}
            level={2}
            variant="headlineSmall"
          >
            Showcase
          </Typography>
          <Typography
            {...firstPaint('intro')}
            variant="bodyMedium"
            style={mutedText}
          >
            {DESCRIPTION}
          </Typography>
        </Column>
        <Column gap="md">
          {showcaseEntries.map((entry) => (
            // `Link asChild` gives the card `href` and `role="link"`, so the
            // export holds a real `<a>` a crawler can follow.
            <Link key={entry.slug} href={`/showcase/${entry.slug}`} asChild>
              <Card variant="outlined">
                <Column px="md" py="sm" gap="xs">
                  <Typography level={3} variant="titleMedium">
                    {entry.title}
                  </Typography>
                  <Typography variant="bodySmall" style={mutedText}>
                    {entry.description}
                  </Typography>
                </Column>
              </Card>
            </Link>
          ))}
        </Column>
      </Container>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
})
