import * as coreCreateTheme from '../create-theme'
import * as core from '../index'
import { deprecatedFunction, deprecatedObject } from '../internal/deprecated'
import * as material from '../material'
import * as materialCreateTheme from '../material/create-theme'

const OBJECTS = ['darkTheme', 'defaultTopAppBarTokens', 'lightTheme'] as const

let warnSpy: jest.SpyInstance

beforeEach(() => {
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  warnSpy.mockRestore()
})

describe('the Material Design 3 names in the root of core', () => {
  it.each(OBJECTS)('%s warns at the first read, one time', (name) => {
    const old = core[name]
    expect(warnSpy).not.toHaveBeenCalled()

    expect({ ...old }).toEqual(material[name])
    expect({ ...old }).toEqual(material[name])

    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain(
      `\`${name}\` from \`@rootnative/core\` is deprecated. ` +
        'Import it from `@rootnative/material3/theme`.',
    )
  })

  it('applyRoundness warns at the first call, one time', () => {
    expect(core.applyRoundness(2)).toEqual(material.applyRoundness(2))
    core.applyRoundness(0)
    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain('`applyRoundness`')
  })

  it('motionTransitions warns at the first call, one time', () => {
    const { motion } = material.lightTheme
    expect(core.motionTransitions(motion)).toEqual(
      material.motionTransitions(motion),
    )
    core.motionTransitions(motion)
    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain('`motionTransitions`')
  })
})

describe('the create-theme entry of core', () => {
  it('createMaterialTheme warns at the first call, one time', () => {
    const { createMaterialTheme } = coreCreateTheme
    expect(warnSpy).not.toHaveBeenCalled()

    const options = { variant: 'vibrant', roundness: 2 } as const
    expect(createMaterialTheme('#006A6A', options)).toEqual(
      materialCreateTheme.createMaterialTheme('#006A6A', options),
    )
    createMaterialTheme('#006A6A')

    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain(
      '`createMaterialTheme` from `@rootnative/core/create-theme` is ' +
        'deprecated. Import it from `@rootnative/material3/create-theme`.',
    )
  })
})

describe('deprecatedObject', () => {
  const raw = material.lightTheme
  let count = 0
  // Each test needs a name of its own, because a name warns only one time.
  const make = () => deprecatedObject(raw, `theme${++count}`, 'old', 'new')

  it('stays quiet while the code only passes the object on', () => {
    const theme = make()
    const pair = { light: theme }
    expect(new WeakMap([[pair.light, 1]]).get(theme)).toBe(1)
    expect('colors' in theme).toBe(true)
    // React Refresh does these two for each export of a module.
    void (theme as unknown as Record<string, unknown>).$$typeof
    Object.getOwnPropertyDescriptor(theme, 'colors')
    expect(warnSpy).not.toHaveBeenCalled()
  })

  it('is plain data after the first read', () => {
    const theme = make()
    expect(theme.colors === raw.colors).toBe(true)
    for (const key of Object.keys(raw)) {
      expect(Object.getOwnPropertyDescriptor(theme, key)).toEqual(
        Object.getOwnPropertyDescriptor({ ...raw }, key),
      )
    }
  })

  it('keeps an assignment away from the real theme', () => {
    const theme = make()
    const shape = material.applyRoundness(2)
    theme.shape = shape
    expect(theme.shape === shape).toBe(true)
    expect(raw.shape === shape).toBe(false)
    expect(theme.colors === raw.colors).toBe(true)
  })

  it('still works when the app freezes it before the first read', () => {
    const theme = Object.freeze(make())
    expect({ ...theme }).toEqual(raw)
    expect(() => {
      ;(theme as { shape: unknown }).shape = {}
    }).toThrow(TypeError)
    expect(warnSpy).toHaveBeenCalledTimes(1)
  })

  // The worklets serializer clones a captured object, then replaces each
  // configurable key with a getter.
  it('survives a clone and a second set of getters', () => {
    const theme = make()
    const clone = Object.fromEntries(Object.entries(theme))
    for (const [key, value] of Object.entries(theme)) {
      Object.defineProperty(theme, key, { get: () => value, set: () => {} })
    }
    expect(clone).toEqual(raw)
    expect(theme.colors === raw.colors).toBe(true)
  })
})

describe('outside development', () => {
  const globals = globalThis as { __DEV__?: boolean }
  const dev = globals.__DEV__

  afterEach(() => {
    globals.__DEV__ = dev
  })

  it.each([false, undefined])(
    'returns the real value when __DEV__ is %s',
    (value) => {
      globals.__DEV__ = value
      const { lightTheme, applyRoundness } = material
      expect(
        deprecatedObject(lightTheme, 'a', 'old', 'new') === lightTheme,
      ).toBe(true)
      expect(
        deprecatedFunction(applyRoundness, 'b', 'old', 'new') ===
          applyRoundness,
      ).toBe(true)
    },
  )
})
