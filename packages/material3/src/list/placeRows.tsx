import { isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { Divider } from '../divider'
import { flattenChildren, placeOf } from '../internal/childPlace'
import { ListItemPlaceContext } from './context'
import { ListDivider } from './ListDivider'
import { ListHeadline } from './ListHeadline'

function isRow(node: ReactNode): node is ReactElement {
  return (
    isValidElement(node) &&
    node.type !== Divider &&
    node.type !== ListDivider &&
    node.type !== ListHeadline
  )
}

/**
 * Gives each row among `children` its place, through context, so a `ListItem`
 * inside another component gets it too. Each element is a row, except a
 * divider and a headline.
 */
export function placeRows(children: ReactNode): ReactNode {
  const nodes = flattenChildren(children)
  const count = nodes.filter(isRow).length
  let index = -1
  return nodes.map((node) => {
    if (!isRow(node)) return node
    index += 1
    return (
      <ListItemPlaceContext.Provider
        key={node.key}
        value={placeOf(index, count)}
      >
        {node}
      </ListItemPlaceContext.Provider>
    )
  })
}
