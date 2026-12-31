import { defineTheme } from '@rootnative/core'
import { lightTheme } from '../theme'
import type { MaterialTheme } from '../theme'

/** The type check reads this file, so each test is also a type test. */
describe('MaterialTheme', () => {
  it('goes through defineTheme with tokens beside it', () => {
    interface AppTheme extends MaterialTheme {
      status: { success: string }
    }
    const theme = defineTheme<AppTheme>({
      ...lightTheme,
      status: { success: '#388E3C' },
    })
    expect(theme.shape.cornerFull).toBe(lightTheme.shape.cornerFull)
  })

  it('requires each MD3 group', () => {
    const withoutMotion = { ...lightTheme, motion: undefined }
    // @ts-expect-error `motion` is required on `MaterialTheme`
    const theme: MaterialTheme = withoutMotion
    expect(theme.motion).toBeUndefined()
  })
})
