import { createContext } from 'react'
import type { PortalStore } from './store'

/**
 * The store of the nearest root `PortalHost`, `null` with no host above.
 *
 * Exported for the component packages of Root Native UI, not for apps. Every
 * package must read this one context: with a second copy, a `Portal` doesn't
 * find the host and renders inline.
 */
export const PortalContext = createContext<PortalStore | null>(null)
