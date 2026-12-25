import { fireEvent, render, screen } from '@testing-library/react-native'
import * as React from 'react'
import { Text, useColorScheme } from 'react-native'
import { ThemeProvider, useThemeMode, useThemeScheme } from '../index'
import { darkTheme } from '../theme/dark'
import { lightTheme } from '../theme/light'

jest.mock('react-native/Libraries/Utilities/useColorScheme')

const mockedUseColorScheme = useColorScheme as jest.MockedFunction<
  typeof useColorScheme
>

const pair = { light: lightTheme, dark: darkTheme }

function Probe({ id = 'scheme' }: { id?: string }) {
  const scheme = useThemeScheme()

  return <Text testID={id}>{String(scheme)}</Text>
}

function Toggle() {
  const { scheme, setMode } = useThemeMode()

  return (
    <Text
      testID="toggle"
      onPress={() => setMode(scheme === 'dark' ? 'light' : 'dark')}
    >
      toggle
    </Text>
  )
}

beforeEach(() => {
  mockedUseColorScheme.mockReturnValue('light')
})

afterEach(() => {
  jest.clearAllMocks()
})

describe('useThemeScheme', () => {
  it('follows the OS under a pair', () => {
    mockedUseColorScheme.mockReturnValue('dark')

    render(
      <ThemeProvider theme={pair}>
        <Probe />
      </ThemeProvider>,
    )

    expect(screen.getByTestId('scheme')).toHaveTextContent('dark')
  })

  it('follows a pinned mode, not the OS', () => {
    mockedUseColorScheme.mockReturnValue('dark')

    render(
      <ThemeProvider theme={pair} mode="light">
        <Probe />
      </ThemeProvider>,
    )

    expect(screen.getByTestId('scheme')).toHaveTextContent('light')
  })

  it('changes when the mode changes', () => {
    render(
      <ThemeProvider theme={pair}>
        <Probe />
        <Toggle />
      </ThemeProvider>,
    )

    expect(screen.getByTestId('scheme')).toHaveTextContent('light')

    fireEvent.press(screen.getByTestId('toggle'))

    expect(screen.getByTestId('scheme')).toHaveTextContent('dark')
  })

  it('is null under a single theme, and does not throw', () => {
    mockedUseColorScheme.mockReturnValue('dark')

    render(
      <ThemeProvider theme={darkTheme}>
        <Probe />
      </ThemeProvider>,
    )

    expect(screen.getByTestId('scheme')).toHaveTextContent('null')
  })

  it('is null with no provider', () => {
    render(<Probe />)

    expect(screen.getByTestId('scheme')).toHaveTextContent('null')
  })

  it('is null under a nested single theme, also below a pair', () => {
    mockedUseColorScheme.mockReturnValue('dark')

    render(
      <ThemeProvider theme={pair}>
        <Probe id="outer" />
        <ThemeProvider theme={lightTheme}>
          <Probe id="inner" />
        </ThemeProvider>
      </ThemeProvider>,
    )

    expect(screen.getByTestId('outer')).toHaveTextContent('dark')
    expect(screen.getByTestId('inner')).toHaveTextContent('null')
  })

  it('reads the scheme of the parent under a nested pair', () => {
    render(
      <ThemeProvider theme={pair} mode="dark">
        <ThemeProvider theme={pair}>
          <Probe />
        </ThemeProvider>
      </ThemeProvider>,
    )

    expect(screen.getByTestId('scheme')).toHaveTextContent('dark')
  })
})
