import { createContext, useContext } from 'react'
import type { PressableKeyDownEvent } from '../internal/pressableKeyDown'
import type { FABMenuColors } from './styles'
import type { FABMenuAlign } from './types'

export interface FABMenuItemContextValue {
  open: boolean
  /** Closes the menu, and on the web gives the focus back to the FAB. */
  close: () => void
  /** Escape on the web closes the menu. */
  onKeyDown: (event: PressableKeyDownEvent) => void
  colors: FABMenuColors
  align: FABMenuAlign
  /** The place of the item, from the top, among `count` items. */
  index: number
  count: number
  /**
   * The lowest item hides last. It reports when it is fully hidden, so the
   * menu can drop the space above the FAB.
   */
  reportLastHidden: (hidden: boolean) => void
}

export const FABMenuItemContext = createContext<FABMenuItemContextValue | null>(
  null,
)

export function useFABMenuItemContext(): FABMenuItemContextValue {
  const value = useContext(FABMenuItemContext)
  if (!value) {
    throw new Error(
      '[@rootnative/components] <FABMenu.Item> must be rendered inside a <FABMenu>.',
    )
  }
  return value
}
