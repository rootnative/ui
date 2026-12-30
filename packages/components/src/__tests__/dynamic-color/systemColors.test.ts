import { requireOptionalNativeModule } from 'expo'
import { Platform } from 'react-native'
import {
  getSystemColors,
  isDynamicColorAvailable,
  resetWarningForTests,
} from '../../dynamic-color/systemColors'
import { darkPalette, lightPalette } from '../../test-support/systemPalette'

jest.mock('expo', () => ({ requireOptionalNativeModule: jest.fn() }))

const requireModule = requireOptionalNativeModule as jest.Mock

function expoUI(overrides: Record<string, unknown> = {}) {
  return {
    getMaterialColors: jest.fn(({ scheme }: { scheme: string }) =>
      scheme === 'light' ? lightPalette : darkPalette,
    ),
    ...overrides,
  }
}

function onAndroid(apiLevel: number) {
  jest.replaceProperty(Platform, 'OS', 'android')
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(apiLevel)
}

let warn: jest.SpyInstance

beforeEach(() => {
  resetWarningForTests()
  requireModule.mockReset()
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('on Android 12 and later', () => {
  beforeEach(() => {
    onAndroid(31)
  })

  it('reads the light and the dark palette of the ExpoUI module', () => {
    const module = expoUI()
    requireModule.mockReturnValue(module)

    const colors = getSystemColors()

    expect(requireModule).toHaveBeenCalledWith('ExpoUI')
    expect(module.getMaterialColors.mock.calls).toEqual([
      [{ scheme: 'light' }],
      [{ scheme: 'dark' }],
    ])
    expect(colors?.light.primary).toBe('#495D92')
    expect(colors?.dark.primary).toBe('#B2C5FF')
    expect(colors?.light).not.toHaveProperty('shadow')
    expect(isDynamicColorAvailable()).toBe(true)
    expect(warn).not.toHaveBeenCalled()
  })

  it('reads the palette again on each call', () => {
    const module = expoUI()
    requireModule.mockReturnValue(module)

    getSystemColors()
    module.getMaterialColors.mockImplementation(() => ({
      ...lightPalette,
      primary: '#3C6939FF',
    }))

    expect(getSystemColors()?.light.primary).toBe('#3C6939')
  })

  it('gives no palette and warns one time when @expo/ui is missing', () => {
    requireModule.mockReturnValue(null)

    expect(getSystemColors()).toBeNull()
    expect(isDynamicColorAvailable()).toBe(false)
    expect(getSystemColors()).toBeNull()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain('npx expo install @expo/ui')
  })

  it('gives no palette and warns when a role is missing in one scheme', () => {
    const { primary: _primary, ...rest } = darkPalette
    requireModule.mockReturnValue(
      expoUI({
        getMaterialColors: ({ scheme }: { scheme: string }) =>
          scheme === 'light' ? lightPalette : rest,
      }),
    )

    expect(getSystemColors()).toBeNull()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain("can't read the palette")
  })

  it('gives no palette and warns when the module has no getMaterialColors', () => {
    requireModule.mockReturnValue({})

    expect(getSystemColors()).toBeNull()
    expect(isDynamicColorAvailable()).toBe(false)
    expect(warn.mock.calls[0][0]).toContain("can't read the palette")
  })

  it('gives no palette, and does not throw, when the native read fails', () => {
    requireModule.mockReturnValue(
      expoUI({
        getMaterialColors: () => {
          throw new Error('The React context is lost.')
        },
      }),
    )

    expect(getSystemColors()).toBeNull()
    expect(warn.mock.calls[0][0]).toContain('The React context is lost.')
  })

  it('does not warn outside development', () => {
    const globals = globalThis as { __DEV__?: boolean }
    globals.__DEV__ = false
    try {
      requireModule.mockReturnValue(null)
      expect(getSystemColors()).toBeNull()
      expect(warn).not.toHaveBeenCalled()
    } finally {
      globals.__DEV__ = true
    }
  })
})

describe('below Android 12', () => {
  it('gives no palette, and leaves the baseline palette of the module unread', () => {
    onAndroid(30)
    const module = expoUI()
    requireModule.mockReturnValue(module)

    expect(getSystemColors()).toBeNull()
    expect(isDynamicColorAvailable()).toBe(false)
    expect(requireModule).not.toHaveBeenCalled()
    expect(module.getMaterialColors).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('on iOS', () => {
  it('gives no palette and does not ask for the native module', () => {
    requireModule.mockReturnValue(expoUI())

    expect(Platform.OS).toBe('ios')
    expect(getSystemColors()).toBeNull()
    expect(isDynamicColorAvailable()).toBe(false)
    expect(requireModule).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})
