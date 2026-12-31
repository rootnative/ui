import { ThemeProvider } from '@rootnative/core'
import type { BaseTheme } from '@rootnative/core'
import { darkTheme, lightTheme } from '@rootnative/core/material'
import {
  __resetWarnOnceForTests,
  renderWithTheme,
} from '@rootnative/utils/test'
import type { RenderWithThemeOptions } from '@rootnative/utils/test'
import { screen } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import { StyleSheet } from 'react-native'
import { Button } from '../button'
import { Checkbox } from '../checkbox'
import { Dialog } from '../dialog'
import { Divider } from '../divider'
import { Layout } from '../layout'
import { PortalHost } from '../portal'
import { Switch } from '../switch'

const body = {
  fontFamily: 'Inter',
  fontSize: 16,
  fontWeight: '400',
  lineHeight: 24,
  letterSpacing: 0,
} as const

const otherLight: BaseTheme = {
  colors: { ink: '#111111', background: '#FAFAFA' },
  typography: { body },
}
const otherDark: BaseTheme = {
  colors: { ink: '#EEEEEE', background: '#0A0A0A' },
  typography: { body },
}

const brandLight = {
  ...lightTheme,
  colors: { ...lightTheme.colors, outlineVariant: '#AA0001' },
}
const brandDark = {
  ...darkTheme,
  colors: { ...darkTheme.colors, outlineVariant: '#AA0002' },
}

const otherPair = { light: otherLight, dark: otherDark }
const keyedPair = {
  light: { ...otherLight, material: brandLight },
  dark: { ...otherDark, material: brandDark },
}

function renderUnder(
  ui: ReactElement,
  options: Pick<RenderWithThemeOptions, 'theme' | 'mode'>,
) {
  return renderWithTheme(<PortalHost>{ui}</PortalHost>, options)
}

const colorOf = (testID: string) =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style).backgroundColor

describe('an MD3 component under a theme of another design system', () => {
  let errorSpy: jest.SpyInstance

  beforeEach(() => {
    __resetWarnOnceForTests()
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    errorSpy.mockRestore()
  })

  const themeWarnings = () =>
    errorSpy.mock.calls
      .map(([message]) => String(message))
      .filter((message) => message.includes('not a Material Design 3 theme'))

  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ] as const)('takes the default of the %s scheme', (mode, expected) => {
    renderUnder(<Divider testID="divider" />, { theme: otherPair, mode })

    expect(colorOf('divider')).toBe(expected.colors.outlineVariant)
  })

  it('takes the light default under a single theme', () => {
    renderUnder(<Divider testID="divider" />, { theme: { ...otherDark } })

    expect(colorOf('divider')).toBe(lightTheme.colors.outlineVariant)
  })

  it('names the `material` key in its warning', () => {
    renderUnder(<Divider />, { theme: { ...otherLight } })

    expect(themeWarnings()).toHaveLength(1)
    expect(themeWarnings()[0]).toContain('`material` key')
  })

  it.each([
    ['light', '#AA0001'],
    ['dark', '#AA0002'],
  ] as const)('reads the `material` key in %s, quietly', (mode, expected) => {
    renderUnder(<Divider testID="divider" />, { theme: keyedPair, mode })

    expect(colorOf('divider')).toBe(expected)
    expect(themeWarnings()).toHaveLength(0)
  })

  it('takes no root token when the `material` key holds a theme', () => {
    renderUnder(<Layout testID="layout" />, {
      theme: keyedPair,
      mode: 'light',
    })

    expect(colorOf('layout')).toBe(brandLight.colors.background)
  })

  it('takes the default for a scheme that has no `material` key', () => {
    renderUnder(<Divider testID="divider" />, {
      theme: { light: keyedPair.light, dark: { ...otherDark } },
      mode: 'dark',
    })

    expect(colorOf('divider')).toBe(darkTheme.colors.outlineVariant)
    expect(themeWarnings()).toHaveLength(1)
  })

  it('reads the theme of the inner provider, not the key of the outer one', () => {
    renderUnder(
      <ThemeProvider theme={otherPair}>
        <Divider testID="divider" />
      </ThemeProvider>,
      { theme: keyedPair, mode: 'dark' },
    )

    expect(colorOf('divider')).toBe(darkTheme.colors.outlineVariant)
  })

  it('animates by registered transition names', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})

    renderUnder(
      <>
        <Button>Save</Button>
        <Switch value onValueChange={() => {}} />
        <Checkbox value onValueChange={() => {}} />
      </>,
      { theme: otherPair },
    )

    const messages = [...warnSpy.mock.calls, ...errorSpy.mock.calls]
      .map(([message]) => String(message))
      .filter((message) => message.includes('Unknown transition name'))
    warnSpy.mockRestore()
    expect(messages).toEqual([])
  })

  it('carries the `material` key of a nested provider through a portal', () => {
    renderUnder(
      <ThemeProvider theme={keyedPair}>
        <Dialog visible onDismiss={() => {}}>
          <Dialog.Content>
            <Divider testID="divider" />
          </Dialog.Content>
        </Dialog>
      </ThemeProvider>,
      { theme: { light: lightTheme, dark: darkTheme }, mode: 'dark' },
    )

    expect(colorOf('divider')).toBe('#AA0002')
  })
})
