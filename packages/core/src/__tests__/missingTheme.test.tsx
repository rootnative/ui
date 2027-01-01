import { render, screen } from '@testing-library/react-native'
import type { ComponentProps } from 'react'
import { Text } from 'react-native'
import { ThemeProvider } from '../index'
import { darkTheme, lightTheme } from '../test-support/themes'

type Theme = ComponentProps<typeof ThemeProvider>['theme']

/** What a bundler gives for a name that core no longer exports. */
const moved = undefined as unknown as typeof lightTheme

const GUIDE = 'https://rootnative.org/ui/upgrade-0-3/#change-the-theme-imports'

let warnSpy: jest.SpyInstance
let errorSpy: jest.SpyInstance

beforeEach(() => {
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
  errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  warnSpy.mockRestore()
  errorSpy.mockRestore()
})

const renderWith = (theme: Theme, mode: 'light' | 'dark') =>
  render(
    <ThemeProvider theme={theme} mode={mode}>
      <Text>app</Text>
    </ThemeProvider>,
  )

describe('a theme pair with a missing theme', () => {
  it.each(['light', 'dark'] as const)(
    'names the %s theme, the new import, doctor and the guide',
    (mode) => {
      const run = () => renderWith({ light: moved, dark: moved }, mode)

      expect(run).toThrow(`pair with no \`${mode}\` theme`)
      expect(run).toThrow('`@rootnative/material3/theme`')
      expect(run).toThrow('npx rootnative@latest doctor')
      expect(run).toThrow(GUIDE)
    },
  )

  it('renders while the scheme has its theme', () => {
    renderWith({ light: lightTheme, dark: moved }, 'light')
    expect(screen.getByText('app')).toBeTruthy()
  })
})

// The warning comes one time, so the quiet case runs first.
describe('a single theme', () => {
  it('is quiet with no `theme` prop, and with a theme', () => {
    render(
      <ThemeProvider>
        <Text>app</Text>
      </ThemeProvider>,
    )
    renderWith(darkTheme, 'light')
    expect(warnSpy).not.toHaveBeenCalled()
  })

  it('warns for `undefined`, one time, and renders', () => {
    renderWith(moved, 'light')
    renderWith(moved, 'light')

    expect(screen.getByText('app')).toBeTruthy()
    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain('`theme={undefined}`')
    expect(warnSpy.mock.calls[0][0]).toContain(GUIDE)
  })
})
