import { useMemo } from 'react'
import { View } from 'react-native'
import {
  AppBarContentColorContext,
  ToolbarSelectedColorsContext,
} from '../icon-button/context'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { createStyles, getToolbarColors } from './styles'
import type { ToolbarProps } from './types'

export function Toolbar({
  children,
  colorStyle = 'standard',
  containerColor,
  contentColor,
  style,
  ...rest
}: ToolbarProps) {
  const theme = useMaterialTheme()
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

  // `toolbar` groups the content for a screen reader. `role` in the props
  // replaces it.
  return (
    <View role="toolbar" {...rest} style={[styles.root, style]}>
      <AppBarContentColorContext.Provider
        value={contentColor ?? colors.content}
      >
        <ToolbarSelectedColorsContext.Provider value={selectedColors}>
          {children}
        </ToolbarSelectedColorsContext.Provider>
      </AppBarContentColorContext.Provider>
    </View>
  )
}
