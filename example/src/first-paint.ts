import {
  SCHEME_ATTRIBUTE,
  THEME_READY_ATTRIBUTE,
} from '@rootnative/core/static-export'
import { Platform } from 'react-native'

type FirstPaintRole = 'title' | 'intro'

/**
 * Marks a text that a dark-scheme visitor sees before the script runs. Spread
 * the result on the `Typography` that holds the text.
 *
 * `schemeGuardCss` hides the page from that visitor until the script shows the
 * dark theme, so a slow connection gives an empty page for seconds. A marked
 * text stays visible in that time, in its dark color. Mark only text with no
 * background of its own.
 */
export function firstPaint(role: FirstPaintRole) {
  return Platform.OS === 'web' ? { dataSet: { paint: role } } : {}
}

/**
 * Marks the page of the docs hero (`?embed=1`) for `firstPaintCss`. The home
 * screen drops its title there after hydration, so it must not show before.
 */
export const embedScript = `if (/[?&]embed=1(&|$)/.test(window.location.search)) {
  document.documentElement.setAttribute('data-embed', '')
}`

/**
 * The CSS for the HTML shell, after `schemeGuardCss` with the same
 * `timeoutMs`. If the script never runs, the guard shows the light page at
 * that time, and the dark colors end with it.
 *
 * Each color is an animation with one value. An animation wins over the color
 * that the export wrote on the element, and gives it back at the end.
 */
export function firstPaintCss(
  colors: Record<FirstPaintRole, string>,
  timeoutMs: number,
): string {
  const waiting = `html[${SCHEME_ATTRIBUTE}='dark']:not([${THEME_READY_ATTRIBUTE}]):not([data-embed])`
  const roles = Object.entries(colors).map(
    ([role, color]) => `@keyframes first-paint-${role} {
  from, to { color: ${color}; }
}
${waiting} [data-paint='${role}'] {
  visibility: visible;
  animation: first-paint-${role} ${timeoutMs}ms;
}
`,
  )
  return roles.join('')
}
