import type * as Fallback from '../../dynamic-color/index'
import type * as Native from '../../dynamic-color/index.native'

const mockExpoLoad = jest.fn()

jest.mock('expo', () => {
  mockExpoLoad()
  return { requireOptionalNativeModule: () => null }
})

// Jest resolves `../../dynamic-color` to the native entry, as Metro does for an
// app. The file extension gets the entry of the other bundlers.
const fallback = jest.requireActual<typeof Fallback>(
  '../../dynamic-color/index.ts',
)
const expoLoadsOfFallback = mockExpoLoad.mock.calls.length

describe('the fallback entry', () => {
  it('does not load expo', () => {
    expect(expoLoadsOfFallback).toBe(0)
  })

  it('gives no palette', () => {
    expect(fallback.getSystemColors()).toBeNull()
    expect(fallback.isDynamicColorAvailable()).toBe(false)
  })

  it('returns the pair that useDynamicTheme got', () => {
    const theme = { colors: {}, typography: {} }
    const pair = { light: theme, dark: theme }

    expect(fallback.useDynamicTheme(pair)).toBe(pair)
  })
})

describe('the native entry', () => {
  it('loads expo, and has the exports of the fallback entry', () => {
    const native = jest.requireActual<typeof Native>(
      '../../dynamic-color/index.native.ts',
    )
    // Each assignment fails the type check when a signature differs.
    const asFallback: typeof Fallback = native
    const asNative: typeof Native = fallback

    expect(mockExpoLoad).toHaveBeenCalledTimes(1)
    expect(Object.keys(asNative).sort()).toEqual(Object.keys(asFallback).sort())
  })
})
