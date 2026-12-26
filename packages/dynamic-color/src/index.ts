// The entry for the web and for each bundler with no `react-native` export
// condition. No system palette exists there, and this file must not load
// `expo`: a web build with no Expo can't resolve it. iOS and Android get
// `index.native.ts`. The type declarations of the package come from this
// file, so the doc comments of the public API are here.
import type { SystemColorPair } from './types'

/**
 * The system color palette for the light and for the dark color scheme: the
 * colors that Android makes from the wallpaper, or that the user picks in
 * Settings.
 *
 * Returns `null` where no system palette exists: on iOS, on the web, below
 * Android 12, and in an app that has no `@expo/ui`.
 *
 * Each call reads the palette again, so call it when the app comes back to
 * the foreground to get a change that the user made in Settings.
 */
export function getSystemColors(): SystemColorPair | null {
  return null
}

/**
 * Whether the device has a system color palette: Android 12 or later, in an
 * app that has `@expo/ui`.
 */
export function isDynamicColorAvailable(): boolean {
  return false
}

export type { SystemColorPair, SystemColors } from './types'
