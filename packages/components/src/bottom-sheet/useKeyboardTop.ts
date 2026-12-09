import { useEffect, useState } from 'react'
import { Dimensions, Keyboard, Platform } from 'react-native'
import type { KeyboardMetrics } from 'react-native'

const SHOW_EVENT =
  Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
const HIDE_EVENT =
  Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'

function topOf(metrics: KeyboardMetrics | null | undefined): number | null {
  if (!metrics) return null
  // With "Prefer Cross-Fade Transitions" on, iOS reports a `screenY` of 0.
  return metrics.screenY > 0
    ? metrics.screenY
    : Dimensions.get('window').height - metrics.height
}

function currentTop(): number | null {
  if (Platform.OS === 'web' || !Keyboard.isVisible()) return null
  return topOf(Keyboard.metrics())
}

/**
 * The screen y of the on-screen keyboard's top edge, or `null` while no
 * keyboard shows. It listens only while `active`.
 *
 * The events are the ones `KeyboardAvoidingView` uses. iOS sends the end frame
 * before the keyboard moves. Android sends it after the keyboard settles, and
 * again when its height changes. iOS sends `keyboardWillHide` for an undocked,
 * split or floating keyboard, which then covers nothing at the bottom. The web
 * has no keyboard events.
 */
export function useKeyboardTop(active: boolean): number | null {
  const [top, setTop] = useState<number | null>(null)

  // A sheet can open over a keyboard that already shows. Read it during the
  // render that turns `active` on, so the first frame already avoids it.
  const [wasActive, setWasActive] = useState(false)
  if (active !== wasActive) {
    setWasActive(active)
    if (active) setTop(currentTop())
  }

  useEffect(() => {
    if (!active || Platform.OS === 'web') return
    const subscriptions = [
      Keyboard.addListener(SHOW_EVENT, (event) =>
        setTop(topOf(event.endCoordinates)),
      ),
      Keyboard.addListener(HIDE_EVENT, () => setTop(null)),
    ]
    return () => subscriptions.forEach((subscription) => subscription.remove())
  }, [active])

  return top
}
