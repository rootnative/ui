import * as core from '@rootnative/core'
import * as coreCreateTheme from '@rootnative/core/create-theme'
import * as coreMaterial from '@rootnative/core/material'
import * as createThemeEntry from '../create-theme'
import * as components from '../index'
import * as themeEntry from '../theme'

describe('the theme subpaths', () => {
  it.each([
    'applyRoundness',
    'darkTheme',
    'defaultTopAppBarTokens',
    'lightTheme',
    'motionTransitions',
  ] as const)('./theme exports the same %s as core', (name) => {
    expect(themeEntry[name] === coreMaterial[name]).toBe(true)
    expect(themeEntry[name] === core[name]).toBe(true)
  })

  it('./create-theme exports the same function as core', () => {
    expect(
      createThemeEntry.createMaterialTheme ===
        coreCreateTheme.createMaterialTheme,
    ).toBe(true)
  })

  // The root has a `Typography` component, and the theme has a `Typography`
  // type. One entry can't export both.
  it('keeps the themes out of the root entry', () => {
    expect(components).not.toHaveProperty('lightTheme')
    expect(components).not.toHaveProperty('createMaterialTheme')
  })
})
