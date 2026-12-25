/**
 * `@rootnative/core/portal`: the overlay layer that every component package
 * shares.
 *
 * It is in core because an app can install more than one component package,
 * and a `Portal` of each one must find the same `PortalHost`.
 *
 * The root entry exports the same names. A component package imports them from
 * there.
 */
export { Portal } from './Portal'
export { PortalHost } from './PortalHost'
export { PortalContext } from './context'
export { DEFAULT_PORTAL_HOST, PORTAL_LAYERS } from './layers'
export type { PortalLayerName } from './layers'
export type { PortalHostProps, PortalProps } from './types'
