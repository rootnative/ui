import * as core from '@rootnative/core'
import * as createThemeEntry from '../create-theme'
import * as components from '../index'
import * as themeEntry from '../theme'

describe('the theme subpaths', () => {
  it('have the MD3 names, and core has none of them', () => {
    const names = [
      ...Object.keys(themeEntry),
      ...Object.keys(createThemeEntry),
    ].sort()
    expect(names).toEqual([
      'applyRoundness',
      'createMaterialTheme',
      'darkTheme',
      'defaultTopAppBarTokens',
      'lightTheme',
      'motionTransitions',
    ])
    expect(names.filter((name) => name in core)).toEqual([])
  })

  // The root has a `Typography` component, and the theme has a `Typography`
  // type. One entry can't export both.
  it('keeps the themes out of the root entry', () => {
    expect(components).not.toHaveProperty('lightTheme')
    expect(components).not.toHaveProperty('createMaterialTheme')
  })
})
