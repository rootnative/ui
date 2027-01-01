import { defineTheme } from '../theme/defineTheme'
import type { BaseTheme, TypographyToken } from '../theme/types'

const body: TypographyToken = {
  fontFamily: 'Inter',
  fontSize: 16,
  fontWeight: '400',
  lineHeight: 24,
  letterSpacing: 0,
}

/**
 * The type check reads this file, so each call below is also a type test of
 * the contract: `BaseTheme` needs `colors` and `typography`, and no group of a
 * design system.
 */
describe('defineTheme', () => {
  it('takes a theme with only colors and typography', () => {
    const theme = defineTheme({
      colors: { brand: '#FF6B00' },
      typography: { body },
    })
    expect(theme.colors.brand).toBe('#FF6B00')
  })

  it('keeps the type of a token group that the theme adds', () => {
    interface BrandTheme extends BaseTheme {
      colors: { brand: string; [key: string]: string }
      typography: { body: TypographyToken; [key: string]: TypographyToken }
      radius: { control: number; card: number }
    }
    const theme = defineTheme<BrandTheme>({
      colors: { brand: '#FF6B00' },
      typography: { body },
      radius: { control: 8, card: 16 },
    })
    const control: number = theme.radius.control
    expect(control).toBe(8)
  })

  it('has no other group on the base theme', () => {
    const base: BaseTheme = { colors: {}, typography: {} }
    // The index signature gives `unknown`.
    const shape: unknown = base.shape
    expect(shape).toBeUndefined()
    // @ts-expect-error `shape` is not a known group of `BaseTheme`
    expect(() => base.shape.cornerFull).toThrow()
  })
})
