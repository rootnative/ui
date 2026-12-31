import type { BaseTheme } from '@rootnative/core'
import { createThemeFamily } from '../theme-family'

interface BrandTheme extends BaseTheme {
  brand: { name: string }
}

const brandTheme = (name: string): BrandTheme => ({
  colors: {},
  typography: {},
  brand: { name },
})

const light = brandTheme('light')
const dark = brandTheme('dark')
const other: BaseTheme = { colors: { ink: '#000000' }, typography: {} }

function setup() {
  const complete = jest.fn((fallback: BrandTheme, theme: BaseTheme) => ({
    ...fallback,
    colors: theme.colors,
  }))
  const find = createThemeFamily<BrandTheme>({
    key: 'brandFamily',
    defaults: { light, dark },
    matches: (theme) => typeof theme.brand === 'object',
    complete,
  })
  return { find, complete }
}

describe('createThemeFamily', () => {
  it('returns the root theme when it matches', () => {
    const { find, complete } = setup()
    const root = brandTheme('root')

    expect(find(root, 'dark')).toBe(root)
    expect(complete).not.toHaveBeenCalled()
  })

  it('prefers a root theme that matches over the family key', () => {
    const { find } = setup()
    const root = { ...brandTheme('root'), brandFamily: brandTheme('key') }

    expect(find(root, 'light')).toBe(root)
  })

  it('returns its own default for the default theme of core', () => {
    const { find, complete } = setup()
    const read = jest.fn()
    const root = Object.defineProperties({} as BaseTheme, {
      [Symbol.for('rootnative.defaultTheme')]: { value: true },
      brand: { enumerable: true, get: read },
    })

    expect(find(root, null)).toBe(light)
    expect(find(root, 'dark')).toBe(dark)
    expect(read).not.toHaveBeenCalled()
    expect(complete).not.toHaveBeenCalled()
  })

  it('returns the theme under the family key', () => {
    const { find, complete } = setup()
    const own = brandTheme('key')

    expect(find({ ...other, brandFamily: own }, 'light')).toBe(own)
    expect(complete).not.toHaveBeenCalled()
  })

  it.each([['a string'], [null], [{ colors: {} }]])(
    'completes the default when the family key holds %p',
    (value) => {
      const { find, complete } = setup()

      find({ ...other, brandFamily: value }, 'light')
      expect(complete).toHaveBeenCalledTimes(1)
    },
  )

  it('completes the default of the scheme, and light with no scheme', () => {
    const { find } = setup()

    expect(find(other, 'light').brand.name).toBe('light')
    expect(find(other, 'dark').brand.name).toBe('dark')
    expect(find({ ...other }, null).brand.name).toBe('light')
    expect(find(other, 'dark').colors).toBe(other.colors)
  })

  it('returns the same object for the same theme and scheme', () => {
    const { find, complete } = setup()

    const first = find(other, 'dark')
    find(other, 'light')

    expect(find(other, 'dark')).toBe(first)
    expect(complete).toHaveBeenCalledTimes(2)
  })
})
