import { Children, Fragment, cloneElement, isValidElement } from 'react'
import type { ReactNode } from 'react'

/** Where a child sits among its siblings. An only child is `single`. */
export type ChildPlace = 'first' | 'middle' | 'last' | 'single'

export function placeOf(index: number, count: number): ChildPlace {
  if (count === 1) return 'single'
  if (index === 0) return 'first'
  if (index === count - 1) return 'last'
  return 'middle'
}

/**
 * `Children.toArray` opens the arrays that `.map` returns, but not a fragment.
 * Each node from inside a fragment gets the fragment key as a prefix, so two
 * fragments can't give the same key twice.
 */
export function flattenChildren(children: ReactNode, prefix = ''): ReactNode[] {
  return Children.toArray(children).flatMap((node) => {
    if (!isValidElement(node)) return [node]
    const key = `${prefix}${node.key ?? ''}`
    if (node.type === Fragment) {
      const { children: inner } = node.props as { children?: ReactNode }
      return flattenChildren(inner, key)
    }
    return [prefix ? cloneElement(node, { key }) : node]
  })
}
