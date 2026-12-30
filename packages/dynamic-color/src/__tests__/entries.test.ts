import * as source from '../../../components/src/dynamic-color/index.native'
import * as entry from '../index.native'

jest.mock('expo', () => ({ requireOptionalNativeModule: () => null }))

describe('the native entry', () => {
  it('has each export of the dynamic-color subpath of components', () => {
    expect(Object.keys(entry).sort()).toEqual(Object.keys(source).sort())
  })
})
