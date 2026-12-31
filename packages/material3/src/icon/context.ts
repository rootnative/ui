import { createContext } from 'react'

/**
 * The color of an `Icon` that sets none. `ListItem` provides it, but the file
 * lives here, because `Icon` reads it. Do not move it to `internal/`. The CLI
 * copies an `internal/` file into each component that imports it, so the row
 * and the icon would each get their own context.
 */
export const IconColorContext = createContext<string | undefined>(undefined)
