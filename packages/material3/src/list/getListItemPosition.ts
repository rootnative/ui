import { placeOf } from '../internal/childPlace'
import type { ListItemPosition } from './types'

/**
 * The `position` of a segmented `ListItem` in a list that `List` does not
 * wrap, such as a `FlatList`. `index` starts at 0, and `count` is the number
 * of items.
 */
export function getListItemPosition(
  index: number,
  count: number,
): ListItemPosition {
  return placeOf(index, count)
}
