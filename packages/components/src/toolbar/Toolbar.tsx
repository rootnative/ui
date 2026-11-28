import { Animated } from '@rootnative/inertia/reanimated'
import { isRTLDirection } from '@rootnative/utils'
import { useCallback, useContext, useMemo, useState } from 'react'
import { Platform, View } from 'react-native'
import type { LayoutChangeEvent, ViewProps } from 'react-native'
import { SafeAreaInsetsContext } from 'react-native-safe-area-context'
import {
  AppBarContentColorContext,
  ToolbarSelectedColorsContext,
} from '../icon-button/context'
import { useBarHideOnScroll } from '../internal/useBarHideOnScroll'
import type { BarHideTranslate } from '../internal/useBarHideOnScroll'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import {
  barEdges,
  barSideEdges,
  useSideInsetBleed,
} from '../layout/edgesContext'
import { SafeAreaView } from '../safe-area'
import {
  FLOATING_TOOLBAR_SCREEN_OFFSET,
  FLOATING_TOOLBAR_SIZE,
  FLOATING_TOOLBAR_VERTICAL_SCREEN_OFFSET,
  createStyles,
  getToolbarColors,
} from './styles'
import type { ToolbarHideEdge, ToolbarProps } from './types'

type FocusEvent = Parameters<NonNullable<ViewProps['onFocus']>>[0]
type PhysicalEdge = 'bottom' | 'top' | 'left' | 'right'

function physicalEdge(edge: ToolbarHideEdge, rtl: boolean): PhysicalEdge {
  if (edge === 'start') {
    return rtl ? 'right' : 'left'
  }
  if (edge === 'end') {
    return rtl ? 'left' : 'right'
  }
  return edge
}

export function Toolbar({
  children,
  variant = 'floating',
  orientation = 'horizontal',
  hideEdge,
  colorStyle = 'standard',
  arrangement = 'space-between',
  insetBottom = false,
  insetSides = true,
  scrollOffset,
  containerColor,
  contentColor,
  style,
  onLayout,
  onFocus,
  ...rest
}: ToolbarProps) {
  const theme = useMaterialTheme()
  const docked = variant === 'docked'
  const vertical = !docked && orientation === 'vertical'
  const colors = useMemo(
    () => getToolbarColors(theme, colorStyle),
    [theme, colorStyle],
  )
  const styles = useMemo(
    () => createStyles(theme, containerColor ?? colors.container),
    [theme, containerColor, colors.container],
  )
  const selectedColors = useMemo(
    () => ({
      container: colors.selectedContainer,
      content: colors.selectedContent,
    }),
    [colors.selectedContainer, colors.selectedContent],
  )

  // A floating toolbar has no side edge, so it never bleeds.
  const sideEdges = barSideEdges(docked && insetSides)
  const sideInsetBleed = useSideInsetBleed(sideEdges)
  const insetEdges = useMemo(
    () => barEdges(sideEdges, insetBottom ? 'bottom' : undefined),
    [sideEdges, insetBottom],
  )
  const rowStyle = useMemo(
    () => [
      styles.dockedRow,
      arrangement === 'fixed' ? styles.dockedRowFixed : null,
    ],
    [styles.dockedRow, styles.dockedRowFixed, arrangement],
  )

  // The toolbar moves by its measured size, so a docked toolbar with the
  // bottom inset, or a size from `style`, leaves the screen fully.
  const [size, setSize] = useState({
    width: FLOATING_TOOLBAR_SIZE,
    height: FLOATING_TOOLBAR_SIZE,
  })
  const insets = useContext(SafeAreaInsetsContext)
  // The edge is resolved on each render: the RTL check reads the document
  // on the web, where the direction can change at run time. A transform
  // doesn't mirror in RTL, so the translate takes the physical edge.
  const edge = physicalEdge(
    hideEdge ?? (vertical ? 'end' : 'bottom'),
    isRTLDirection(),
  )
  let hideDistance: number
  let hideTranslate: BarHideTranslate
  if (docked) {
    hideDistance = size.height
    hideTranslate = { translateY: [0, size.height] }
  } else {
    const alongY = edge === 'bottom' || edge === 'top'
    const screenOffset = vertical
      ? FLOATING_TOOLBAR_VERTICAL_SCREEN_OFFSET
      : FLOATING_TOOLBAR_SCREEN_OFFSET
    hideDistance =
      (alongY ? size.height : size.width) + screenOffset + (insets?.[edge] ?? 0)
    const target =
      edge === 'top' || edge === 'left' ? -hideDistance : hideDistance
    hideTranslate = alongY
      ? { translateY: [0, target] }
      : { translateX: [0, target] }
  }
  const { hideStyle, show } = useBarHideOnScroll(
    scrollOffset,
    hideDistance,
    hideTranslate,
  )

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout
      setSize((current) =>
        current.width === width && current.height === height
          ? current
          : { width, height },
      )
      onLayout?.(event)
    },
    [onLayout],
  )

  // On web, Tab can reach a control while the toolbar is off screen. Focus
  // bubbles to the root there, and the toolbar comes back.
  const handleFocus = useCallback(
    (event: FocusEvent) => {
      show()
      onFocus?.(event)
    },
    [show, onFocus],
  )

  const content = (
    <AppBarContentColorContext.Provider value={contentColor ?? colors.content}>
      <ToolbarSelectedColorsContext.Provider value={selectedColors}>
        {children}
      </ToolbarSelectedColorsContext.Provider>
    </AppBarContentColorContext.Provider>
  )

  // `toolbar` groups the content for a screen reader. `role` in the props
  // replaces it.
  if (docked) {
    return (
      <Animated.View
        role="toolbar"
        {...rest}
        onLayout={handleLayout}
        onFocus={handleFocus}
        style={[styles.docked, hideStyle, style, sideInsetBleed]}
      >
        <SafeAreaView edges={insetEdges}>
          <View style={rowStyle}>{content}</View>
        </SafeAreaView>
      </Animated.View>
    )
  }

  // ARIA reads a toolbar as horizontal unless it says otherwise. React Native
  // has no `aria-orientation`, and both web runtimes pass it to the DOM.
  const orientationProps =
    vertical && Platform.OS === 'web'
      ? { 'aria-orientation': 'vertical' as const }
      : undefined

  return (
    <Animated.View
      role="toolbar"
      {...orientationProps}
      {...rest}
      onLayout={handleLayout}
      onFocus={handleFocus}
      style={[
        styles.floating,
        vertical ? styles.floatingVertical : styles.floatingHorizontal,
        hideStyle,
        style,
      ]}
    >
      {content}
    </Animated.View>
  )
}
