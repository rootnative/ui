import * as material from '../theme'

// `rootnative add` copies this file into a project. `scripts/build-registry.ts`
// makes it from the theme modules of this package.
const copied = jest.requireActual<Record<string, unknown>>(
  '../../../../registry/rootnative-theme',
)

describe('the theme file that the CLI copies', () => {
  it('has each value of ./theme, except motionTransitions', () => {
    const { motionTransitions, ...expected } = material
    expect(motionTransitions).toBeDefined()
    expect(Object.keys(copied).sort()).toEqual(Object.keys(expected).sort())
  })

  it.each(['darkTheme', 'defaultTopAppBarTokens', 'lightTheme'] as const)(
    '%s is equal to the one of ./theme',
    (name) => {
      expect(copied[name]).toEqual(material[name])
    },
  )

  it('applyRoundness gives the same shape', () => {
    const applyRoundness =
      copied.applyRoundness as typeof material.applyRoundness
    expect(applyRoundness(1.5)).toEqual(material.applyRoundness(1.5))
  })
})
