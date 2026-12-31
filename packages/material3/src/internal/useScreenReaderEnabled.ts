import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

/**
 * Whether a screen reader is on (iOS and Android), while `active`. Always
 * `false` on the web.
 */
export function useScreenReaderEnabled(active: boolean): boolean {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    // react-native-web resolves `isScreenReaderEnabled` to `true` on every
    // page, so on web the check would read every page as read aloud.
    if (!active || Platform.OS === 'web') {
      return
    }
    let mounted = true
    AccessibilityInfo.isScreenReaderEnabled().then((value) => {
      if (mounted) {
        setEnabled(value)
      }
    })
    const subscription = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      setEnabled,
    )
    return () => {
      mounted = false
      subscription.remove()
    }
  }, [active])

  return active && enabled
}
