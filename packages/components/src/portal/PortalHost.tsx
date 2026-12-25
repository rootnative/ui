import { PortalHost as CorePortalHost } from '@rootnative/core/portal'
import { useContext } from 'react'
import { SafeAreaRoot } from '../safe-area'
import { PortalContext } from './context'
import type { PortalHostProps } from './types'

/**
 * The host of the overlay layer in core, which has no safe-area dependency.
 * A root host adds the `SafeAreaProvider` that the components of this package
 * read. A named host is below a root host, so it adds nothing.
 */
export function PortalHost(props: PortalHostProps) {
  const isBelowHost = useContext(PortalContext) !== null
  const host = <CorePortalHost {...props} />

  if (isBelowHost && props.name !== undefined) return host

  return <SafeAreaRoot>{host}</SafeAreaRoot>
}
