import type { MaterialTheme } from '@rootnative/material3/theme'

declare module '@rootnative/core' {
  interface Register {
    theme: MaterialTheme
  }
}
