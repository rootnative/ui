function flagWith(reactNative: object): boolean {
  let flag = false
  jest.isolateModules(() => {
    jest.doMock('react-native', () => reactNative)
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    flag = require('../layout/supportsMinWidth').supportsMinWidth
  })
  return flag
}

describe('supportsMinWidth', () => {
  it('is false on native', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    expect(require('../layout/supportsMinWidth').supportsMinWidth).toBe(false)
  })

  it('is true on the web when StyleSheet has the flag', () => {
    expect(
      flagWith({
        Platform: { OS: 'web' },
        StyleSheet: { unstable_supportsMinWidth: true },
      }),
    ).toBe(true)
  })

  it('is false on native, also with the flag', () => {
    expect(
      flagWith({
        Platform: { OS: 'ios' },
        StyleSheet: { unstable_supportsMinWidth: true },
      }),
    ).toBe(false)
  })

  it('is false on a web runtime with no flag', () => {
    expect(flagWith({ Platform: { OS: 'web' }, StyleSheet: {} })).toBe(false)
  })

  it('is false for a flag that is not true', () => {
    expect(
      flagWith({
        Platform: { OS: 'web' },
        StyleSheet: { unstable_supportsMinWidth: 'yes' },
      }),
    ).toBe(false)
  })
})
