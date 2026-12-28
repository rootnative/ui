import { Animated } from '@rootnative/inertia/reanimated'
import { resolveLogicalKey } from '@rootnative/utils'
import { useContext, useMemo } from 'react'
import type { ReactElement } from 'react'
import { Text, View } from 'react-native'
import { IconColorContext } from '../icon/context'
import { AnimatedPressable } from '../internal/AnimatedPressable'
import { composeHandlers } from '../internal/composeHandlers'
import { webOutlineReset } from '../internal/focusOutline'
import { pointerEvents } from '../internal/pointerEvents'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { useStateLayer } from '../internal/useStateLayer'
import { ListContext, ListItemPlaceContext } from './context'
import {
  contentGapStyle,
  createListItemStyles,
  resolveListItemColors,
  sideInsetStyle,
} from './styles'
import type {
  ListItemChoiceProps,
  ListItemLines,
  ListItemPosition,
  ListItemProps,
} from './types'
import { useSegmentedShape } from './useSegmentedShape'
import type { SegmentedShape } from './useSegmentedShape'

function getLines(
  supportingText: string | undefined,
  overlineText: string | undefined,
  supportingTextNumberOfLines: number,
): ListItemLines {
  // `0` removes the limit, so the text can wrap the same as a limit above 1.
  const supportingTextCanWrap =
    supportingTextNumberOfLines === 0 || supportingTextNumberOfLines > 1
  if (supportingText && (overlineText || supportingTextCanWrap)) return 3
  if (supportingText || overlineText) return 2
  return 1
}

interface WithSegmentedShapeProps {
  position: ListItemPosition
  isSelected: boolean
  disabled: boolean
  children: (shape: SegmentedShape) => ReactElement
}

/** A component of its own, so a standard item doesn't pay for the morph. */
function WithSegmentedShape({
  position,
  isSelected,
  disabled,
  children,
}: WithSegmentedShapeProps) {
  return children(useSegmentedShape(position, isSelected, disabled))
}

export function ListItem({
  headlineText,
  supportingText,
  overlineText,
  trailingSupportingText,
  leadingContent,
  trailingContent,
  variant: variantProp,
  position,
  selected,
  checked,
  onPress,
  disabled = false,
  containerColor,
  contentColor,
  supportingTextNumberOfLines = 1,
  headlineNumberOfLines = 1,
  overlineNumberOfLines = 1,
  style,
  ...props
}: ListItemProps & ListItemChoiceProps) {
  const isInteractive = onPress !== undefined
  const isDisabled = isInteractive && Boolean(disabled)
  const choiceRole =
    selected !== undefined
      ? 'radio'
      : checked !== undefined
        ? 'checkbox'
        : undefined
  const isSelected = (selected ?? checked) === true
  const theme = useMaterialTheme()
  const list = useContext(ListContext)
  const place = useContext(ListItemPlaceContext)
  const variant = variantProp ?? list.variant
  const resolvedPosition = position ?? place ?? 'single'
  const colors = useMemo(
    () =>
      resolveListItemColors(theme, {
        variant,
        isSelected,
        isDisabled,
        listContainerColor: list.containerColor,
      }),
    [theme, variant, isSelected, isDisabled, list.containerColor],
  )
  const lines = getLines(
    supportingText,
    overlineText,
    supportingTextNumberOfLines,
  )
  const styles = useMemo(
    () =>
      createListItemStyles(theme, {
        lines,
        variant,
        position: resolvedPosition,
        isSelected,
        colors,
        containerColor,
        contentColor,
      }),
    [
      theme,
      lines,
      variant,
      resolvedPosition,
      isSelected,
      colors,
      containerColor,
      contentColor,
    ],
  )
  // Keys resolved on each render, not in a memo, so the one-sided styles
  // follow a runtime change of the document `dir` on the web.
  const paddingStartKey = resolveLogicalKey('paddingStart')
  const paddingEndKey = resolveLogicalKey('paddingEnd')
  const marginStartKey = resolveLogicalKey('marginStart')
  const marginEndKey = resolveLogicalKey('marginEnd')
  const inset = useMemo(
    () => sideInsetStyle(theme, paddingStartKey, paddingEndKey, variant),
    [theme, paddingStartKey, paddingEndKey, variant],
  )
  const leadingGap = useMemo(
    () => contentGapStyle(theme, marginEndKey, variant),
    [theme, marginEndKey, variant],
  )
  const trailingBlockStyle = useMemo(
    () => [
      styles.trailingBlock,
      contentGapStyle(theme, marginStartKey, variant),
    ],
    [styles.trailingBlock, theme, marginStartKey, variant],
  )

  // State-layer crossfade (rest → focus → hover → press, press wins) with
  // keyboard-only focus gating, driven by the shared MD3 state-layer hook.
  // Layers never derive from contentColor, which only recolors the headline.
  const {
    style: stateLayerStyle,
    handlers,
    focusRingStyle: animatedFocusRingStyle,
  } = useStateLayer({
    rest: colors.container,
    content: colors.stateLayer,
    containerColor,
    disabled: isDisabled,
  })

  const content = (
    <IconColorContext.Provider value={colors.icon}>
      {leadingContent != null && (
        <View style={leadingGap}>{leadingContent}</View>
      )}
      <View style={styles.textBlock}>
        {overlineText != null && (
          <Text
            style={styles.overlineText}
            numberOfLines={overlineNumberOfLines}
          >
            {overlineText}
          </Text>
        )}
        <Text style={styles.headlineText} numberOfLines={headlineNumberOfLines}>
          {headlineText}
        </Text>
        {supportingText != null && (
          <Text
            style={styles.supportingText}
            numberOfLines={supportingTextNumberOfLines}
          >
            {supportingText}
          </Text>
        )}
      </View>
      {(trailingContent != null || trailingSupportingText != null) && (
        <View style={trailingBlockStyle}>
          {trailingSupportingText != null && (
            <Text style={styles.trailingSupportingText} numberOfLines={1}>
              {trailingSupportingText}
            </Text>
          )}
          {trailingContent}
        </View>
      )}
    </IconColorContext.Provider>
  )

  if (!isInteractive) {
    return (
      <View {...props} style={[styles.container, inset, style]}>
        {content}
      </View>
    )
  }

  const renderPressable = (shape?: SegmentedShape) => (
    <AnimatedPressable
      // Default role and state — placed before the props spread so
      // consumer-provided `accessibilityRole` / `role` / `aria-checked` props
      // win (e.g. "link", "switch").
      accessibilityRole={choiceRole ?? 'button'}
      aria-checked={choiceRole && isSelected}
      {...props}
      aria-disabled={isDisabled}
      hitSlop={4}
      disabled={isDisabled}
      onPress={onPress}
      {...composeHandlers(
        shape ? composeHandlers(handlers, shape.handlers) : handlers,
        props,
      )}
      style={[
        styles.container,
        inset,
        webOutlineReset,
        styles.interactiveContainer,
        // The gesture-layer style owns backgroundColor (rest included) and
        // must come after the static container background so Reanimated's
        // prop diff sees it.
        stateLayerStyle,
        shape?.style,
        isDisabled ? styles.disabledContainer : undefined,
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.focusRing,
          shape?.ringStyle,
          animatedFocusRingStyle,
          pointerEvents.none,
        ]}
      />
      {isDisabled ? (
        <View style={styles.disabledContentWrapper}>{content}</View>
      ) : (
        content
      )}
    </AnimatedPressable>
  )

  if (variant !== 'segmented') return renderPressable()
  return (
    <WithSegmentedShape
      position={resolvedPosition}
      isSelected={isSelected}
      disabled={isDisabled}
    >
      {renderPressable}
    </WithSegmentedShape>
  )
}
