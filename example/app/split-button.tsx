import {
  Column,
  Container,
  Menu,
  Row,
  SplitButton,
  Typography,
} from '@rootnative/components'
import type {
  SplitButtonSize,
  SplitButtonVariant,
} from '@rootnative/components'
import { useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { catalogMetadata } from '../src/metadata'
import { ScreenIntro } from '../src/ScreenIntro'
import { ScreenNavFooter } from '../src/ScreenNavFooter'

const variants: SplitButtonVariant[] = [
  'filled',
  'tonal',
  'elevated',
  'outlined',
]

const sizes: SplitButtonSize[] = [
  'extraSmall',
  'small',
  'medium',
  'large',
  'extraLarge',
]

export function generateMetadata() {
  return catalogMetadata('/split-button')
}

function SaveSplitButton({
  variant,
  onAction,
}: {
  variant: SplitButtonVariant
  onAction: (action: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Menu
      visible={open}
      onDismiss={() => setOpen(false)}
      align="end"
      anchor={
        <SplitButton
          variant={variant}
          leadingIcon="content-save-outline"
          onPress={() => onAction(`Save (${variant})`)}
          expanded={open}
          onExpandedChange={setOpen}
          trailingAccessibilityLabel={`More save options, ${variant}`}
        >
          Save
        </SplitButton>
      }
    >
      <Menu.Item
        label="Save as"
        leadingIcon="content-save-edit-outline"
        onPress={() => onAction(`Save as (${variant})`)}
      />
      <Menu.Item
        label="Save all"
        leadingIcon="content-save-all-outline"
        onPress={() => onAction(`Save all (${variant})`)}
      />
    </Menu>
  )
}

export default function SplitButtonScreen() {
  const [lastAction, setLastAction] = useState('nothing yet')

  return (
    <ScrollView style={styles.container}>
      <Container width="expanded" p="lg" gap="lg">
        <ScreenIntro />
        <Typography variant="bodyMedium" style={styles.muted}>
          MD3 Expressive split button: a main action, and a trailing button that
          opens a menu of related actions.
        </Typography>

        <Column gap="sm">
          <Typography variant="titleSmall">
            Variants, each with a menu
          </Typography>
          <Typography variant="bodySmall" style={styles.muted}>
            Last action: {lastAction}
          </Typography>
          <Row gap="md" wrap>
            {variants.map((variant) => (
              <SaveSplitButton
                key={variant}
                variant={variant}
                onAction={setLastAction}
              />
            ))}
          </Row>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Sizes</Typography>
          {sizes.map((size) => (
            <Column key={size} gap="xs">
              <Typography variant="labelSmall" style={styles.muted}>
                {size}
              </Typography>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.sizeScrollContent}
              >
                <SplitButton
                  size={size}
                  variant="tonal"
                  leadingIcon="send-outline"
                  trailingAccessibilityLabel={`More send options, ${size}`}
                >
                  Send
                </SplitButton>
              </ScrollView>
            </Column>
          ))}
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Icon only</Typography>
          <SplitButton
            variant="outlined"
            leadingIcon="reply-outline"
            accessibilityLabel="Reply"
            trailingAccessibilityLabel="More reply options"
          />
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Custom trailing icon</Typography>
          <Typography variant="bodySmall" style={styles.muted}>
            The default chevron turns when expanded. An icon that you pass
            doesn&apos;t turn.
          </Typography>
          <SplitButton
            trailingIcon="dots-vertical"
            trailingAccessibilityLabel="More share options"
          >
            Share
          </SplitButton>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Disabled</Typography>
          <Row gap="md" wrap>
            <SplitButton disabled trailingAccessibilityLabel="More options">
              Filled
            </SplitButton>
            <SplitButton
              variant="outlined"
              disabled
              trailingAccessibilityLabel="More options"
            >
              Outlined
            </SplitButton>
          </Row>
        </Column>

        <Column gap="sm">
          <Typography variant="titleSmall">Custom colors</Typography>
          <SplitButton
            containerColor="#E8DEF8"
            contentColor="#4A148C"
            leadingIcon="palette-outline"
            trailingAccessibilityLabel="More theme options"
          >
            Theme
          </SplitButton>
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
  sizeScrollContent: {
    paddingEnd: 24,
  },
})
