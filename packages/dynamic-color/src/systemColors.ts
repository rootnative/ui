import { requireOptionalNativeModule } from 'expo'
import { Platform } from 'react-native'
import { mapColors } from './mapColors'
import type { SystemColorPair } from './types'

/**
 * The part of the native module of `@expo/ui` that this package reads.
 *
 * `@expo/ui/jetpack-compose` exports the same function, but that entry also
 * loads each Compose component: about 130 KB of Hermes bytecode in an app
 * that uses none of them. `expo-ui-contract.test.ts` checks the names below
 * against the source of the installed `@expo/ui`.
 */
interface ExpoUIModule {
  getMaterialColors?: (options: { scheme: 'light' | 'dark' }) => unknown
}

// Android 12. Below it, Android has no system palette, and the native module
// gives the static MD3 baseline palette in its place.
const FIRST_API_LEVEL = 31

let warned = false

function warnOnce(message: string): void {
  if (!__DEV__ || warned) return
  warned = true
  console.warn(`[@rootnative/dynamic-color] ${message}`)
}

function nativeModule(): ExpoUIModule | null {
  if (Platform.OS !== 'android' || Platform.Version < FIRST_API_LEVEL) {
    return null
  }
  const module = requireOptionalNativeModule<ExpoUIModule>('ExpoUI')
  if (!module) {
    warnOnce(
      'The native module of @expo/ui is missing, so the theme keeps its own colors. Run `npx expo install @expo/ui`, then build the app again.',
    )
  }
  return module
}

export function isDynamicColorAvailable(): boolean {
  return typeof nativeModule()?.getMaterialColors === 'function'
}

export function getSystemColors(): SystemColorPair | null {
  const module = nativeModule()
  if (!module) return null
  try {
    const light = mapColors(module.getMaterialColors?.({ scheme: 'light' }))
    const dark = mapColors(module.getMaterialColors?.({ scheme: 'dark' }))
    if (light && dark) return { light, dark }
    warnOnce(
      "This version can't read the palette that @expo/ui gave, so the theme keeps its own colors.",
    )
  } catch (error) {
    warnOnce(`The read of the system palette failed: ${String(error)}`)
  }
  return null
}

export function resetWarningForTests(): void {
  warned = false
}
