import { useMemo } from 'react'
import { View } from 'react-native'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import { ListContext } from './context'
import { ListHeadline } from './ListHeadline'
import { ListItemContainer } from './ListItemContainer'
import { placeRows } from './placeRows'
import { createListStyles } from './styles'
import type { ListProps } from './types'

export function List({
  children,
  variant = 'standard',
  containerColor,
  headline,
  headingLevel = 2,
  headlineStyle,
  style,
  ...props
}: ListProps) {
  const theme = useMaterialTheme()
  const styles = useMemo(() => createListStyles(theme), [theme])
  const context = useMemo(
    () => ({ variant, containerColor }),
    [variant, containerColor],
  )

  return (
    <View {...props} style={[styles.container, style]}>
      {headline !== undefined ? (
        <ListHeadline headingLevel={headingLevel} style={headlineStyle}>
          {headline}
        </ListHeadline>
      ) : null}
      <ListContext.Provider value={context}>
        {variant === 'segmented' ? (
          <View style={styles.segments}>{placeRows(children)}</View>
        ) : (
          children
        )}
      </ListContext.Provider>
    </View>
  )
}

List.Headline = ListHeadline
List.ItemContainer = ListItemContainer
