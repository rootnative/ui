import { StyleSheet } from 'react-native'

export const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
  },
  // In a style, not in the prop that react-native-web deprecated. Keep it last
  // in a style array: that is where the prop used to land.
  boxNone: {
    pointerEvents: 'box-none',
  },
})
