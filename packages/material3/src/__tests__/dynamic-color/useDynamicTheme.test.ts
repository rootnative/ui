import type { BaseTheme } from '@rootnative/core'
import { act, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'
import { mapColors } from '../../dynamic-color/mapColors'
import { getSystemColors } from '../../dynamic-color/systemColors'
import type { SystemColorPair } from '../../dynamic-color/types'
import { useDynamicTheme } from '../../dynamic-color/useDynamicTheme'
import { darkPalette, lightPalette } from '../../test-support/systemPalette'

// A factory, not an automock: an automock loads the real file, and that
// file loads `expo`.
jest.mock('../../dynamic-color/systemColors', () => ({
  getSystemColors: jest.fn(),
}))

const readSystemColors = getSystemColors as jest.Mock

interface TestTheme extends BaseTheme {
  shape: { radius: number }
}

function testTheme(surface: string): TestTheme {
  return {
    colors: {
      primary: '#111111',
      surface,
      shadow: '#222222',
      brand: '#333333',
    },
    typography: {},
    shape: { radius: 8 },
  }
}

const light = testTheme('#FFFFFF')
const dark = testTheme('#000000')

function systemColors(lightPrimary = '#495D92FF'): SystemColorPair {
  const pair = {
    light: mapColors({ ...lightPalette, primary: lightPrimary }),
    dark: mapColors(darkPalette),
  }
  if (!pair.light || !pair.dark) throw new Error('The fixture is not valid.')
  return { light: pair.light, dark: pair.dark }
}

let changeAppState: (state: AppStateStatus) => void
const removeListener = jest.fn()

beforeEach(() => {
  readSystemColors.mockReset()
  removeListener.mockReset()
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    changeAppState = (state) => act(() => listener(state))
    return { remove: removeListener }
  })
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('with no system palette', () => {
  it('returns the pair that it got', () => {
    readSystemColors.mockReturnValue(null)
    const pair = { light, dark }

    const { result } = renderHook(() => useDynamicTheme(pair))

    expect(result.current).toBe(pair)
  })
})

describe('with a system palette', () => {
  it('has the system colors in the first render', () => {
    readSystemColors.mockReturnValue(systemColors())
    const renders: string[] = []

    renderHook(() => {
      const theme = useDynamicTheme({ light, dark })
      renders.push(theme.light.colors.primary)
      return theme
    })

    expect(renders[0]).toBe('#495D92')
  })

  it('replaces the colors of each theme, and keeps the other tokens', () => {
    readSystemColors.mockReturnValue(systemColors())

    const { result } = renderHook(() => useDynamicTheme({ light, dark }))

    expect(result.current.light.colors.primary).toBe('#495D92')
    expect(result.current.light.colors.surface).toBe('#FAF8FF')
    expect(result.current.dark.colors.primary).toBe('#B2C5FF')
    expect(result.current.light.typography).toBe(light.typography)
    // The hook gives back the theme type that it got: with `BaseTheme`, this
    // line fails the type check.
    const radius: number = result.current.dark.shape.radius
    expect(radius).toBe(8)
    expect(result.current.dark.shape).toBe(dark.shape)
  })

  it('keeps a color role that Android does not have', () => {
    readSystemColors.mockReturnValue(systemColors())

    const { result } = renderHook(() => useDynamicTheme({ light, dark }))

    expect(result.current.light.colors.shadow).toBe('#222222')
    expect(result.current.light.colors.brand).toBe('#333333')
  })

  it('does not change the themes that it got', () => {
    readSystemColors.mockReturnValue(systemColors())

    renderHook(() => useDynamicTheme({ light, dark }))

    expect(light.colors.primary).toBe('#111111')
    expect(dark.colors.primary).toBe('#111111')
  })

  it('returns the same pair while nothing changes', () => {
    readSystemColors.mockReturnValue(systemColors())

    const { result, rerender } = renderHook(() =>
      useDynamicTheme({ light, dark }),
    )
    const first = result.current
    rerender({})

    expect(result.current).toBe(first)
  })

  it('makes a new pair when a theme of the fallback changes', () => {
    readSystemColors.mockReturnValue(systemColors())
    const other = testTheme('#EEEEEE')
    other.shape = { radius: 2 }

    const { result, rerender } = renderHook(
      ({ theme }: { theme: TestTheme }) =>
        useDynamicTheme({ light: theme, dark }),
      { initialProps: { theme: light } },
    )
    const first = result.current
    rerender({ theme: other })

    expect(result.current).not.toBe(first)
    expect(result.current.light.shape.radius).toBe(2)
    expect(result.current.light.colors.primary).toBe('#495D92')
  })
})

describe('when the app comes back to the foreground', () => {
  it('reads the palette again, and keeps the pair for the same colors', () => {
    readSystemColors.mockImplementation(() => systemColors())
    const { result } = renderHook(() => useDynamicTheme({ light, dark }))
    const first = result.current
    const reads = readSystemColors.mock.calls.length

    changeAppState('active')

    expect(readSystemColors).toHaveBeenCalledTimes(reads + 1)
    expect(result.current).toBe(first)
  })

  it('gives the new colors after a palette change', () => {
    readSystemColors.mockReturnValue(systemColors())
    const { result } = renderHook(() => useDynamicTheme({ light, dark }))
    const first = result.current

    readSystemColors.mockReturnValue(systemColors('#3C6939FF'))
    changeAppState('active')

    expect(result.current).not.toBe(first)
    expect(result.current.light.colors.primary).toBe('#3C6939')
  })

  it('sees a change in the dark colors only', () => {
    readSystemColors.mockReturnValue(systemColors())
    const { result } = renderHook(() => useDynamicTheme({ light, dark }))

    const next = systemColors()
    next.dark = { ...next.dark, scrim: '#101010' }
    readSystemColors.mockReturnValue(next)
    changeAppState('active')

    expect(result.current.dark.colors.scrim).toBe('#101010')
  })

  it('goes back to the fallback when the palette is gone', () => {
    readSystemColors.mockReturnValue(systemColors())
    const pair = { light, dark }
    const { result } = renderHook(() => useDynamicTheme(pair))

    readSystemColors.mockReturnValue(null)
    changeAppState('active')

    expect(result.current).toBe(pair)
  })

  it('takes a palette that was not there at the start', () => {
    readSystemColors.mockReturnValue(null)
    const { result } = renderHook(() => useDynamicTheme({ light, dark }))

    readSystemColors.mockReturnValue(systemColors())
    changeAppState('active')

    expect(result.current.light.colors.primary).toBe('#495D92')
  })

  it('does not read when the app goes to the background', () => {
    readSystemColors.mockReturnValue(systemColors())
    renderHook(() => useDynamicTheme({ light, dark }))
    const reads = readSystemColors.mock.calls.length

    changeAppState('background')
    changeAppState('inactive')

    expect(readSystemColors).toHaveBeenCalledTimes(reads)
  })
})

it('stops listening when it unmounts', () => {
  readSystemColors.mockReturnValue(null)
  const { unmount } = renderHook(() => useDynamicTheme({ light, dark }))

  expect(AppState.addEventListener).toHaveBeenCalledWith(
    'change',
    expect.any(Function),
  )
  expect(removeListener).not.toHaveBeenCalled()
  unmount()

  expect(removeListener).toHaveBeenCalledTimes(1)
})
