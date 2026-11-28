import { useMemo } from 'react'
import { Platform, View } from 'react-native'
import {
  AppBarContentColorContext,
  ToolbarSelectedColorsContext,
} from '../icon-button/context'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import {
  barEdges,
  barSideEdges,
  useSideInsetBleed,
} from '../layout/edgesContext'
import { SafeAreaView } from '../safe-area'
import { createStyles, getToolbarColors } from './styles'
import type { ToolbarProps } from './types'

export function Toolbar({
  children,
  variant = 'floating',
  orientation = 'horizontal',
  colorStyle = 'standard',
  arrangement = 'space-between',
  insetBottom = false,
  insetSides = true,
  containerColor,
  contentColor,
  style,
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
      <View
        role="toolbar"
        {...rest}
        style={[styles.docked, style, sideInsetBleed]}
      >
        <SafeAreaView edges={insetEdges}>
          <View style={rowStyle}>{content}</View>
        </SafeAreaView>
      </View>
    )
  }

  // ARIA reads a toolbar as horizontal unless it says otherwise. React Native
  // has no `aria-orientation`, and both web runtimes pass it to the DOM.
  const orientationProps =
    vertical && Platform.OS === 'web'
      ? { 'aria-orientation': 'vertical' as const }
      : undefined

  return (
    <View
      role="toolbar"
      {...orientationProps}
      {...rest}
      style={[
        styles.floating,
        vertical ? styles.floatingVertical : styles.floatingHorizontal,
        style,
      ]}
    >
      {content}
    </View>
  )
}
