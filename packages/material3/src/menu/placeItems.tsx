import { isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { flattenChildren, placeOf } from '../internal/childPlace'
import { MenuItemPlaceContext } from './context'
import { MenuItem } from './MenuItem'

function isMenuItem(node: ReactNode): node is ReactElement {
  return isValidElement(node) && node.type === MenuItem
}

/**
 * Gives each `Menu.Item` among `children` its place, through context, so the
 * item can round its outer corners. Items count when they are direct children,
 * in an array, or in a fragment. Other children, such as a `Divider`, don't
 * count.
 */
export function placeItems(children: ReactNode): ReactNode {
  const nodes = flattenChildren(children)
  const count = nodes.filter(isMenuItem).length
  let index = -1
  return nodes.map((node) => {
    if (!isMenuItem(node)) return node
    index += 1
    return (
      <MenuItemPlaceContext.Provider
        key={node.key}
        value={placeOf(index, count)}
      >
        {node}
      </MenuItemPlaceContext.Provider>
    )
  })
}
