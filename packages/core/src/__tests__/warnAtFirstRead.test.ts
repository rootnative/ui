import { warnAtFirstRead } from '../internal/warnAtFirstRead'
import { lightTheme as raw } from '../test-support/themes'

const warn = jest.fn()
const make = () => warnAtFirstRead(raw, warn)

beforeEach(() => {
  warn.mockClear()
})

describe('warnAtFirstRead', () => {
  it('stays quiet while the code only passes the object on', () => {
    const theme = make()
    const pair = { light: theme }
    expect(new WeakMap([[pair.light, 1]]).get(theme)).toBe(1)
    expect('colors' in theme).toBe(true)
    // React Refresh does these two for each export of a module.
    void (theme as unknown as Record<string, unknown>).$$typeof
    Object.getOwnPropertyDescriptor(theme, 'colors')
    expect(warn).not.toHaveBeenCalled()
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
    const typography = {}
    theme.typography = typography
    expect(theme.typography === typography).toBe(true)
    expect(raw.typography === typography).toBe(false)
    expect(theme.colors === raw.colors).toBe(true)
  })

  it('still works when the app freezes it before the first read', () => {
    const theme = Object.freeze(make())
    expect({ ...theme }).toEqual(raw)
    expect(() => {
      ;(theme as { colors: unknown }).colors = {}
    }).toThrow(TypeError)
    expect(warn).toHaveBeenCalledTimes(1)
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
