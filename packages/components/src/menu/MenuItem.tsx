import { useIconResolver } from '@rootnative/core'
import type { MaterialTheme } from '@rootnative/core/material'
import {
  Animated,
  interpolate,
  useAnimatedStyle,
} from '@rootnative/inertia/reanimated'
import { alphaColor, renderIcon, resolveLogicalKey } from '@rootnative/utils'
import { useContext, useMemo } from 'react'
import { Platform, Text, View } from 'react-native'
import type { ViewProps } from 'react-native'
import { AnimatedPressable } from '../internal/AnimatedPressable'
import type { ChildPlace } from '../internal/childPlace'
import { webOutlineReset } from '../internal/focusOutline'
import { pointerEvents } from '../internal/pointerEvents'
import { useBooleanProgress } from '../internal/useBooleanProgress'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { useStateLayer } from '../internal/useStateLayer'
import { warnOnce } from '../internal/warnOnce'
import { MenuItemPlaceContext, useMenuContext } from './context'
import {
  ITEM_FOCUS_RING_INSET,
  MENU_ITEM_ICON_SIZE,
  VERTICAL_MENU_ITEM_GAP,
  VERTICAL_MENU_ITEM_ICON_SIZE,
  createMenuItemStyles,
  trailingStartStyle,
  verticalMenuPalette,
} from './styles'
import type { MenuColorStyle, MenuItemProps } from './types'

type CheckKind = 'radio' | 'checkbox'
type Role = NonNullable<ViewProps['role']>

// React Native's role type has no `menuitemradio` or `menuitemcheckbox`, and
// Android drops a role it doesn't know, which would lose "menu item". So
// native keeps `menuitem`, where `aria-checked` alone reads the state.
// react-native-web writes the role string to the DOM as it is.
function itemRole(kind: CheckKind | undefined): Role {
  if (kind === undefined || Platform.OS !== 'web') return 'menuitem'
  const webRole: string = `menuitem${kind}`
  return webRole as Role
}

interface ItemColors {
  /** Content color for the whole item, or `undefined` for the defaults. */
  content: string | undefined
  rest: string
  disabledContainer: string | undefined
}

/**
 * The baseline menu takes the `MenuTokens` selected colors, and a disabled
 * selected item keeps the plain colors on the 12% `onSurface` container. The
 * vertical menu takes the colors of its color style: a selected item keeps
 * the selected colors when disabled, both at 38%, and the disabled content of
 * any other item takes the disabled content color.
 */
function resolveItemColors(
  theme: MaterialTheme,
  isVertical: boolean,
  colorStyle: MenuColorStyle,
  isChecked: boolean,
  disabled: boolean,
): ItemColors {
  const { colors, stateLayer } = theme
  const showsSelected = isChecked && !disabled
  if (!isVertical) {
    return {
      content: showsSelected ? colors.onSecondaryContainer : undefined,
      rest: showsSelected ? colors.secondaryContainer : 'transparent',
      disabledContainer: isChecked
        ? alphaColor(colors.onSurface, stateLayer.disabledContainerOpacity)
        : undefined,
    }
  }
  const palette = verticalMenuPalette(theme, colorStyle)
  return {
    content: isChecked
      ? palette.selectedContent
      : disabled
        ? palette.disabledContent
        : palette.content,
    rest: showsSelected ? palette.selectedContainer : 'transparent',
    disabledContainer: isChecked
      ? alphaColor(palette.selectedContainer, stateLayer.disabledOpacity)
      : undefined,
  }
}

/** Top and bottom corner radius of a vertical menu item at rest. */
function restCorners(theme: MaterialTheme, place: ChildPlace) {
  const inner = theme.shape.cornerExtraSmall
  const outer = theme.shape.cornerMedium
  if (place === 'first') return { top: outer, bottom: inner }
  if (place === 'last') return { top: inner, bottom: outer }
  return { top: inner, bottom: inner }
}

export function MenuItem({
  label,
  leadingIcon,
  trailingIcon,
  trailingText,
  supportingText,
  selectedLeadingIcon,
  onPress,
  closeOnPress = true,
  disabled = false,
  selected,
  checked,
  containerColor,
  contentColor,
  labelStyle,
  style,
  testID,
}: MenuItemProps) {
  const { dismiss, variant, colorStyle } = useMenuContext('Menu.Item')
  const place = useContext(MenuItemPlaceContext)
  const theme = useMaterialTheme()
  const resolver = useIconResolver()
  const isVertical = variant === 'vertical'

  // The MD3 baseline menu item has no supporting text and no selected icon.
  if (
    !isVertical &&
    (supportingText !== undefined || selectedLeadingIcon !== undefined)
  ) {
    warnOnce(
      'menu-item-vertical-props-baseline',
      '[@rootnative/components] <Menu.Item> supportingText and ' +
        'selectedLeadingIcon work in a vertical menu only. A baseline menu ' +
        'ignores them.',
    )
  }
  const shownSupportingText = isVertical ? supportingText : undefined
  const shownSelectedIcon = isVertical ? selectedLeadingIcon : undefined

  const checkKind: CheckKind | undefined =
    selected !== undefined
      ? 'radio'
      : checked !== undefined
        ? 'checkbox'
        : undefined
  const isChecked = (selected ?? checked) === true
  const itemColors = resolveItemColors(
    theme,
    isVertical,
    colorStyle,
    isChecked,
    disabled,
  )
  const resolvedContentColor = contentColor ?? itemColors.content

  const styles = useMemo(
    () => createMenuItemStyles(theme, resolvedContentColor, variant),
    [theme, resolvedContentColor, variant],
  )

  const {
    style: stateLayerStyle,
    handlers,
    focusRingStyle: animatedFocusRingStyle,
  } = useStateLayer({
    rest: itemColors.rest,
    content: resolvedContentColor ?? theme.colors.onSurface,
    containerColor,
    disabled,
    disabledContainerColor: itemColors.disabledContainer,
  })

  // A vertical item morphs to the selected shape on `fastSpatial`, as the
  // Compose `shapeByInteraction` does. The focus ring follows, 2dp inside.
  const selectedProgress = useBooleanProgress(isChecked, 'spring-fast-spatial')
  const { top, bottom } = restCorners(theme, place)
  const selectedCorner = theme.shape.cornerMedium
  const shapeStyle = useAnimatedStyle(() => {
    'worklet'
    const t = interpolate(selectedProgress.value, [0, 1], [top, selectedCorner])
    const b = interpolate(
      selectedProgress.value,
      [0, 1],
      [bottom, selectedCorner],
    )
    return {
      borderTopLeftRadius: t,
      borderTopRightRadius: t,
      borderBottomLeftRadius: b,
      borderBottomRightRadius: b,
    }
  })
  const ringShapeStyle = useAnimatedStyle(() => {
    'worklet'
    const t = interpolate(selectedProgress.value, [0, 1], [top, selectedCorner])
    const b = interpolate(
      selectedProgress.value,
      [0, 1],
      [bottom, selectedCorner],
    )
    return {
      borderTopLeftRadius: Math.max(0, t - ITEM_FOCUS_RING_INSET),
      borderTopRightRadius: Math.max(0, t - ITEM_FOCUS_RING_INSET),
      borderBottomLeftRadius: Math.max(0, b - ITEM_FOCUS_RING_INSET),
      borderBottomRightRadius: Math.max(0, b - ITEM_FOCUS_RING_INSET),
    }
  })

  // With no `leadingIcon`, the selected icon grows in on `fastSpatial` and
  // fades in on `fastEffects`, as the Compose `expandHorizontally` and
  // `fadeIn` do. The gap after the icon grows with it: while the slot is
  // closed, a negative end margin cancels the row gap, so the label lines up
  // with an item that has no icon. Compose keeps that gap.
  const growsSelectedIcon =
    shownSelectedIcon !== undefined && leadingIcon === undefined
  const selectedFade = useBooleanProgress(isChecked, 'spring-fast-effects')
  // Resolved on each render: react-native-web writes a logical key against
  // the document `dir` at the time the style is made.
  const marginEndKey = resolveLogicalKey('marginEnd')
  const growingIconStyle = useAnimatedStyle(() => {
    'worklet'
    // The spring can pass 0 on the way back. A width below 0 is not valid.
    const open = Math.max(0, selectedProgress.value)
    return {
      width: open * VERTICAL_MENU_ITEM_ICON_SIZE,
      [marginEndKey]: (open - 1) * VERTICAL_MENU_ITEM_GAP,
      opacity: selectedFade.value,
    }
  })

  const checkedState =
    checkKind === undefined ? undefined : { 'aria-checked': isChecked }

  // Icon color derives from the item's content color, not from `labelStyle` —
  // `labelStyle` is text-only per the override contract.
  const iconColor = resolvedContentColor ?? theme.colors.onSurfaceVariant
  const iconSize = isVertical
    ? VERTICAL_MENU_ITEM_ICON_SIZE
    : MENU_ITEM_ICON_SIZE
  const iconProps = useMemo(
    () => ({ size: iconSize, color: iconColor }),
    [iconSize, iconColor],
  )

  const leading = renderIcon(
    isChecked && shownSelectedIcon !== undefined
      ? shownSelectedIcon
      : leadingIcon,
    iconProps,
    resolver,
  )
  const growingIcon = growsSelectedIcon
    ? renderIcon(shownSelectedIcon, iconProps, resolver)
    : null
  const trailing = renderIcon(trailingIcon, iconProps, resolver)

  const contentStyle = useMemo(
    () => [styles.content, disabled ? styles.disabledContent : undefined],
    [styles, disabled],
  )
  const resolvedLabelStyle = useMemo(
    () => [styles.label, labelStyle],
    [styles.label, labelStyle],
  )
  // Resolved on each render, not in a memo, so the trailing content follows a
  // runtime change of the document `dir` on the web.
  const marginStartKey = resolveLogicalKey('marginStart')
  const trailingStart = useMemo(
    () => trailingStartStyle(marginStartKey),
    [marginStartKey],
  )
  const trailingTextStyle = useMemo(
    () => [styles.trailingText, trailingStart],
    [styles.trailingText, trailingStart],
  )

  return (
    <AnimatedPressable
      testID={testID}
      role={itemRole(checkKind)}
      aria-disabled={disabled}
      {...checkedState}
      disabled={disabled}
      onPress={() => {
        onPress?.()
        if (closeOnPress) dismiss()
      }}
      {...handlers}
      style={[
        styles.container,
        shownSupportingText !== undefined
          ? styles.withSupportingText
          : undefined,
        webOutlineReset,
        disabled ? styles.disabledContainer : styles.interactiveContainer,
        // The gesture-layer style owns backgroundColor (rest included), so it
        // has to come after the static container style for Reanimated's prop
        // diff to see it.
        stateLayerStyle,
        isVertical ? shapeStyle : undefined,
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.focusRing,
          isVertical ? ringShapeStyle : undefined,
          animatedFocusRingStyle,
          pointerEvents.none,
        ]}
      />
      <View style={contentStyle}>
        {/* The wrapper stays conditional: `contentStyle` lays its children out
            with a gap, so an always-rendered wrapper would add an empty slot
            when the item has no icon. */}
        {growingIcon ? (
          <Animated.View
            aria-hidden
            style={[styles.growingIconSlot, growingIconStyle]}
          >
            {growingIcon}
          </Animated.View>
        ) : leading ? (
          <View aria-hidden>{leading}</View>
        ) : null}
        {shownSupportingText !== undefined ? (
          <View style={styles.labelColumn}>
            <Text style={resolvedLabelStyle} numberOfLines={1}>
              {label}
            </Text>
            <Text style={styles.supportingText}>{shownSupportingText}</Text>
          </View>
        ) : (
          <Text style={resolvedLabelStyle} numberOfLines={1}>
            {label}
          </Text>
        )}
        {trailingText !== undefined ? (
          <Text style={trailingTextStyle} numberOfLines={1}>
            {trailingText}
          </Text>
        ) : null}
        {trailing ? (
          <View
            aria-hidden
            style={trailingText === undefined ? trailingStart : undefined}
          >
            {trailing}
          </View>
        ) : null}
      </View>
    </AnimatedPressable>
  )
}
