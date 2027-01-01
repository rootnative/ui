import { createContext } from 'react'
import type { ListItemPosition, ListVariant } from './types'

export interface ListContextValue {
  /** The variant of each item that sets none. */
  variant: ListVariant
  /** The resting container color of each item, or the variant default. */
  containerColor: string | undefined
}

export const ListContext = createContext<ListContextValue>({
  variant: 'standard',
  containerColor: undefined,
})

/** The place that a segmented `List` gives to each row. `null` outside one. */
export const ListItemPlaceContext = createContext<ListItemPosition | null>(null)
