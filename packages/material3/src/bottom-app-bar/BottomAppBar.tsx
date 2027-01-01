import { Animated } from '@rootnative/inertia/reanimated'
import { resolveLogicalKey } from '@rootnative/utils'
import { useCallback, useMemo, useState } from 'react'
import { View } from 'react-native'
import type { LayoutChangeEvent, ViewProps } from 'react-native'
import { FAB } from '../fab'
import { IconButton } from '../icon-button'
import { AppBarContentColorContext } from '../icon-button/context'
import { useBarHideOnScroll } from '../internal/useBarHideOnScroll'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import {
  barEdges,
  barSideEdges,
  useSideInsetBleed,
} from '../layout/edgesContext'
import { SafeAreaView } from '../safe-area'
import {
  BOTTOM_APP_BAR_HEIGHT,
  createStyles,
  fabFrameStyle,
  rowInsetStyle,
} from './styles'
import type { BottomAppBarProps } from './types'

type FocusEvent = Parameters<NonNullable<ViewProps['onFocus']>>[0]

export function BottomAppBar({
  actions,
  leading,
  fab,
  insetBottom = false,
  insetSides = true,
  scrollOffset,
  containerColor,
  contentColor,
  style,
  onLayout,
  onFocus,
  ...rest
}: BottomAppBarProps) {
  const theme = useMaterialTheme()
  const sideEdges = barSideEdges(insetSides)
  const sideInsetBleed = useSideInsetBleed(sideEdges)
  // The side insets keep the actions clear of the notch in landscape, see
  // `insetSides`. The bottom inset is opt-in, see `insetBottom`.
  const insetEdges = useMemo(
    () => barEdges(sideEdges, insetBottom ? 'bottom' : undefined),
    [sideEdges, insetBottom],
  )
  const styles = useMemo(
    () => createStyles(theme, containerColor),
    [theme, containerColor],
  )
  // Keys resolved on each render, not in a memo, so the one-sided styles
  // follow a runtime change of the document `dir` on the web.
  const paddingStartKey = resolveLogicalKey('paddingStart')
  const paddingEndKey = resolveLogicalKey('paddingEnd')
  const rowStyle = useMemo(
    () => [styles.row, rowInsetStyle(paddingStartKey)],
    [styles.row, paddingStartKey],
  )
  const fabFrame = useMemo(() => fabFrameStyle(paddingEndKey), [paddingEndKey])
  const resolvedContentColor = contentColor ?? theme.colors.onSurfaceVariant

  // The bar moves by its measured height, so the bottom inset and a height
  // from `style` leave it fully off screen.
  const [height, setHeight] = useState(BOTTOM_APP_BAR_HEIGHT)
  const hideTranslate = useMemo(
    () => ({ translateY: [0, height] as const }),
    [height],
  )
  const { hideStyle, show } = useBarHideOnScroll(
    scrollOffset,
    height,
    hideTranslate,
  )

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      setHeight(event.nativeEvent.layout.height)
      onLayout?.(event)
    },
    [onLayout],
  )

  // On web, Tab can reach a control while the bar is off screen. Focus
  // bubbles to the root there, and the bar comes back.
  const handleFocus = useCallback(
    (event: FocusEvent) => {
      show()
      onFocus?.(event)
    },
    [show, onFocus],
  )

  const leadingContent = useMemo(() => {
    if (leading) {
      return leading
    }

    if (!actions || actions.length === 0) {
      return null
    }

    // Key by position: a key from the icon mounts a new button when a toggle
    // action changes its icon, and the focus goes away.
    return actions.map((action, index) => (
      <View key={index} style={styles.iconFrame}>
        <IconButton
          icon={action.icon}
          size="small"
          variant="standard"
          accessibilityLabel={action.accessibilityLabel}
          onPress={action.onPress}
          disabled={action.disabled}
        />
      </View>
    ))
  }, [actions, leading, styles.iconFrame])

  // The built-in buttons read their color from the context, not from
  // `iconColor`, so their hover and press layers derive from the slot color.
  const row = (
    <View style={rowStyle}>
      <AppBarContentColorContext.Provider value={resolvedContentColor}>
        <View style={styles.slot}>{leadingContent}</View>
      </AppBarContentColorContext.Provider>
      {fab ? (
        <>
          <View style={styles.spacer} />
          <View style={fabFrame}>
            <FAB
              icon={fab.icon}
              label={fab.label}
              variant={fab.variant ?? 'secondary'}
              elevated={false}
              accessibilityLabel={fab.accessibilityLabel}
              onPress={fab.onPress}
              disabled={fab.disabled}
            />
          </View>
        </>
      ) : null}
    </View>
  )

  // `toolbar` groups the actions for a screen reader. `role` in the props
  // replaces it.
  return (
    <Animated.View
      role="toolbar"
      {...rest}
      onLayout={handleLayout}
      onFocus={handleFocus}
      style={[styles.root, hideStyle, style, sideInsetBleed]}
    >
      <SafeAreaView edges={insetEdges}>{row}</SafeAreaView>
    </Animated.View>
  )
}
