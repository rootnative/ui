import { useTheme } from '@rootnative/core'
import {
  Button,
  Column,
  Divider,
  IconButton,
  Row,
  Typography,
} from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { usePathname } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Linking, Platform, StyleSheet, View } from 'react-native'
import { DOCS_BASE_URL, findEntry } from './catalog'
import { canCopy, copyToClipboard } from './clipboard'
import { firstPaint } from './first-paint'
import { useHydrated } from './use-hydrated'

const COPIED_RESET_MS = 1600

const monoFontFamily = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'ui-monospace, SFMono-Regular, Menlo, monospace',
})

/**
 * Header block for a component demo screen: title, one-line description, the
 * `rootnative add` command, and a link to the component's docs page.
 *
 * Takes no props — it resolves the current route against the catalog, so a
 * screen only has to render it as the first child of its scroll content.
 * Renders nothing on a route that isn't in the catalog. The head of the page
 * comes from `RouteHead` in the root layout, from the same catalog entry.
 */
export function ScreenIntro() {
  const theme = useTheme<MaterialTheme>()
  const pathname = usePathname()
  const hydrated = useHydrated()
  const entry = useMemo(() => findEntry(pathname), [pathname])
  const [copied, setCopied] = useState(false)
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  )

  useEffect(() => {
    return () => clearTimeout(resetTimer.current)
  }, [])

  const command = entry?.add ? `npx rootnative add ${entry.add}` : undefined
  const docsPath = entry?.docs

  const handleCopy = useCallback(async () => {
    if (!command || !(await copyToClipboard(command))) {
      return
    }

    setCopied(true)
    clearTimeout(resetTimer.current)
    resetTimer.current = setTimeout(() => setCopied(false), COPIED_RESET_MS)
  }, [command])

  const handleOpenDocs = useCallback(() => {
    if (docsPath) {
      Linking.openURL(`${DOCS_BASE_URL}${docsPath}`)
    }
  }, [docsPath])

  // `canCopy` reads `navigator`, which the export server does not have. The
  // static HTML holds no button, so the hydrating render must agree with it.
  const showCopyButton = hydrated && canCopy()
  const commandSurfaceStyle = useMemo(
    () => ({ backgroundColor: theme.colors.surfaceContainerHigh }),
    [theme.colors.surfaceContainerHigh],
  )
  // A Text in a row doesn't shrink by default. This one must, so the copy
  // button stays in the pill. At a large text size the command wraps, and
  // the pill grows with it: a command cut short is of no use.
  const commandTextStyle = useMemo(
    () => ({ fontFamily: monoFontFamily, flexShrink: 1 }),
    [],
  )

  if (!entry) {
    return null
  }

  return (
    <Column gap="md">
      <Column gap="xs">
        <Typography {...firstPaint('title')} level={2} variant="headlineSmall">
          {entry.label}
        </Typography>
        <Typography
          {...firstPaint('intro')}
          variant="bodyMedium"
          color={theme.colors.onSurfaceVariant}
        >
          {entry.description}
        </Typography>
      </Column>

      <Row gap="sm" align="center" wrap>
        {command ? (
          <Row
            gap="sm"
            align="center"
            style={[
              styles.commandSurface,
              showCopyButton
                ? styles.commandSurfaceWithCopy
                : styles.commandSurfacePlain,
              commandSurfaceStyle,
            ]}
          >
            <Typography
              variant="bodySmall"
              selectable
              color={theme.colors.onSurfaceVariant}
              style={commandTextStyle}
            >
              {command}
            </Typography>
            {showCopyButton ? (
              // IconButton pins its own wrapper to the start of its parent,
              // and its `style` prop lands inside that wrapper. The View has
              // no such rule, so the pill centres it.
              <View style={styles.copyFrame}>
                <IconButton
                  icon={copied ? 'check' : 'content-copy'}
                  variant="standard"
                  size="extraSmall"
                  onPress={handleCopy}
                  accessibilityLabel={
                    copied ? 'Command copied' : `Copy "${command}"`
                  }
                />
              </View>
            ) : null}
          </Row>
        ) : null}

        {docsPath ? (
          <Button
            variant="text"
            size="small"
            trailingIcon="open-in-new"
            onPress={handleOpenDocs}
            accessibilityLabel={`Open the ${entry.label} documentation`}
          >
            Docs
          </Button>
        ) : null}
      </Row>

      <Divider />
    </Column>
  )
}

const styles = StyleSheet.create({
  commandSurface: {
    borderRadius: 8,
    minHeight: 40,
    maxWidth: '100%',
    paddingStart: 12,
    paddingVertical: 4,
  },
  // The copy button carries its own touch padding, so the end inset shrinks.
  commandSurfaceWithCopy: {
    paddingEnd: 4,
  },
  commandSurfacePlain: {
    paddingEnd: 12,
  },
  copyFrame: {
    justifyContent: 'center',
  },
})
