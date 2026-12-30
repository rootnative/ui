import { renderHook } from '@testing-library/react-native'
import * as webSource from '../../../components/src/dynamic-color/index'
import * as nativeSource from '../../../components/src/dynamic-color/index.native'
import * as webEntry from '../index'
import * as nativeEntry from '../index.native'

jest.mock('expo', () => ({ requireOptionalNativeModule: () => null }))

describe.each([
  ['web', webEntry, webSource],
  ['native', nativeEntry, nativeSource],
])('the %s entry', (_, entry, source) => {
  it('has each export of the dynamic-color subpath of components', () => {
    expect(Object.keys(entry).sort()).toEqual(Object.keys(source).sort())
  })

  it('wraps each one, so that it warns', () => {
    const unwrapped = Object.keys(source).filter(
      (name) =>
        entry[name as keyof typeof entry] ===
        source[name as keyof typeof source],
    )
    expect(unwrapped).toEqual([])
  })
})

// The two entries share the helper, so a name warns one time for both.
describe('the deprecation', () => {
  let warnSpy: jest.SpyInstance

  beforeEach(() => {
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    warnSpy.mockRestore()
  })

  const expectOneWarning = (name: string) => {
    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain(
      `\`${name}\` from \`@rootnative/dynamic-color\` is deprecated. ` +
        'Import it from `@rootnative/material3/dynamic-color`.',
    )
  }

  it('getSystemColors warns at the first call, one time', () => {
    expect(nativeEntry.getSystemColors()).toBeNull()
    nativeEntry.getSystemColors()
    expectOneWarning('getSystemColors')
  })

  it('isDynamicColorAvailable warns at the first call, one time', () => {
    expect(webEntry.isDynamicColorAvailable()).toBe(false)
    webEntry.isDynamicColorAvailable()
    expectOneWarning('isDynamicColorAvailable')
  })

  it('useDynamicTheme warns in the first render, and works as before', () => {
    const theme = { colors: {}, typography: {} }
    const pair = { light: theme, dark: theme }
    const { result, rerender } = renderHook(() =>
      nativeEntry.useDynamicTheme(pair),
    )
    rerender({})

    expect(result.current).toBe(pair)
    expectOneWarning('useDynamicTheme')
  })
})
