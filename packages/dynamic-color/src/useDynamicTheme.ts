import type { BaseTheme, ThemePair } from '@rootnative/core'
import { useEffect, useMemo, useState } from 'react'
import { AppState } from 'react-native'
import { SYSTEM_ROLE_NAMES } from './mapColors'
import { getSystemColors } from './systemColors'
import type { SystemColorPair, SystemColors } from './types'

function sameColors(
  a: SystemColorPair | null,
  b: SystemColorPair | null,
): boolean {
  if (a === null || b === null) return a === b
  return SYSTEM_ROLE_NAMES.every(
    (role) => a.light[role] === b.light[role] && a.dark[role] === b.dark[role],
  )
}

function withColors<T extends BaseTheme>(theme: T, colors: SystemColors): T {
  return { ...theme, colors: { ...theme.colors, ...colors } }
}

export function useDynamicTheme<T extends ThemePair>(fallback: T): T {
  // The initializer reads in the first render, so the colors of the fallback
  // never show first.
  const [system, setSystem] = useState(getSystemColors)

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return
      const next = getSystemColors()
      // The same object for the same colors: a new pair renders each
      // consumer of the theme again.
      setSystem((current) => (sameColors(current, next) ? current : next))
    })
    return () => subscription.remove()
  }, [])

  // The two themes are the dependencies, not the pair: an app usually writes
  // the pair inline, as a new object on each render.
  const { light, dark } = fallback
  const themed = useMemo(
    () =>
      system && {
        light: withColors(light, system.light),
        dark: withColors(dark, system.dark),
      },
    [light, dark, system],
  )

  return themed ? (themed as T) : fallback
}
