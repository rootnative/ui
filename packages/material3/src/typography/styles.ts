import { StyleSheet } from 'react-native'
import type { MaterialTheme } from '../theme'

export function createStyles(theme: MaterialTheme) {
  return StyleSheet.create({
    base: {
      color: theme.colors.onSurface,
    },
  })
}
