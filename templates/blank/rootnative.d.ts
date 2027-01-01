import type { MaterialTheme } from '@rootnative/material3/theme'

// The type that `useTheme()` returns. Change it when you change the theme that
// `ThemeProvider` gets.
declare module '@rootnative/core' {
  interface Register {
    theme: MaterialTheme
  }
}
