import { useContext, useMemo } from 'react'
import { View } from 'react-native'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { ListContext, ListItemPlaceContext } from './context'
import { createListItemContainerStyles, restContainerColor } from './styles'
import type { ListItemContainerProps } from './types'

export function ListItemContainer({
  children,
  variant: variantProp,
  position,
  containerColor,
  style,
  ...props
}: ListItemContainerProps) {
  const theme = useMaterialTheme()
  const list = useContext(ListContext)
  const place = useContext(ListItemPlaceContext)
  const variant = variantProp ?? list.variant
  const resolvedPosition = position ?? place ?? 'single'
  const resolvedColor =
    containerColor ?? restContainerColor(theme, variant, list.containerColor)
  const styles = useMemo(
    () =>
      createListItemContainerStyles(theme, {
        variant,
        position: resolvedPosition,
        containerColor: resolvedColor,
      }),
    [theme, variant, resolvedPosition, resolvedColor],
  )

  return (
    <View {...props} style={[styles.container, style]}>
      {children}
    </View>
  )
}
