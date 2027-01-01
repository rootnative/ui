import { Platform, StyleSheet } from 'react-native'

/**
 * True on a web runtime that takes the `unstable_minWidth` style key. The
 * flag doesn't change in a session, so a component can choose its code path
 * one time, when the module loads.
 */
export const supportsMinWidth =
  Platform.OS === 'web' &&
  (StyleSheet as unknown as { unstable_supportsMinWidth?: unknown })
    .unstable_supportsMinWidth === true
