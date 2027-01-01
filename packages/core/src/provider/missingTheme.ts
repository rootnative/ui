import { isDev } from '../internal/warnAtFirstRead'

// An app that skipped 0.2.4 never saw its warnings. A bundler gives `undefined`
// for a name that a package no longer exports, and it says nothing.
const HOW_TO_FIX =
  'Since 0.3.0, `lightTheme`, `darkTheme` and the other Material Design 3 ' +
  'names come from `@rootnative/material3/theme`. An import of one from ' +
  '`@rootnative/core` gives `undefined`. Run `npx rootnative@latest doctor` ' +
  'to list each old import. The guide: ' +
  'https://rootnative.org/ui/upgrade-0-3/#change-the-theme-imports'

export function missingPairTheme(scheme: 'light' | 'dark'): Error {
  return new Error(
    `[rootnative] \`ThemeProvider\` got a \`{ light, dark }\` pair with no ` +
      `\`${scheme}\` theme. ${HOW_TO_FIX}`,
  )
}

let hasWarned = false

/** For `theme={undefined}`. A provider with no `theme` prop is fine. */
export function warnUndefinedTheme(): void {
  if (!isDev() || hasWarned) return
  hasWarned = true
  console.warn(
    '[rootnative] `ThemeProvider` got `theme={undefined}`, so the components ' +
      `use their default light theme. ${HOW_TO_FIX}`,
  )
}
