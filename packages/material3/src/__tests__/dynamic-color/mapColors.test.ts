import { mapColors, SYSTEM_ROLE_NAMES } from '../../dynamic-color/mapColors'
import { darkPalette, lightPalette } from '../../test-support/systemPalette'

describe('mapColors', () => {
  it('maps each role of a recorded palette to a 6-digit color', () => {
    for (const palette of [lightPalette, darkPalette]) {
      const colors = mapColors(palette)
      expect(Object.keys(colors ?? {}).sort()).toEqual(
        [...SYSTEM_ROLE_NAMES].sort(),
      )
      for (const value of Object.values(colors ?? {})) {
        expect(value).toMatch(/^#[0-9A-F]{6}$/)
      }
    }
  })

  it('has the 48 roles of Android, with no shadow', () => {
    expect(SYSTEM_ROLE_NAMES).toHaveLength(48)
    expect(SYSTEM_ROLE_NAMES).not.toContain('shadow')
  })

  it('keeps the value of each role', () => {
    expect(mapColors(lightPalette)).toMatchObject({
      primary: '#495D92',
      onPrimary: '#FFFFFF',
      surfaceContainer: '#EEEDF4',
      error: '#B3261E',
    })
    expect(mapColors(darkPalette)).toMatchObject({
      primary: '#B2C5FF',
      surfaceContainer: '#1E1F25',
    })
  })

  it('keeps the alpha of a color that is not opaque', () => {
    const colors = mapColors({ ...lightPalette, scrim: '#00000052' })
    expect(colors?.scrim).toBe('#00000052')
  })

  it('leaves out a key that is not a role', () => {
    const colors = mapColors({ ...lightPalette, brand: '#123456FF' })
    expect(colors).not.toBeNull()
    expect(colors).not.toHaveProperty('brand')
  })

  it('returns null when a role is missing', () => {
    const { outline: _outline, ...rest } = lightPalette
    expect(mapColors(rest)).toBeNull()
  })

  it.each(['#495D92', '495D92FF', 'rgb(73, 93, 146)', '', 4283129234, null])(
    'returns null when a role has the value %p',
    (value) => {
      expect(mapColors({ ...lightPalette, primary: value })).toBeNull()
    },
  )

  it.each([null, undefined, 'primary', 42])(
    'returns null for the palette %p',
    (palette) => {
      expect(mapColors(palette)).toBeNull()
    },
  )
})
