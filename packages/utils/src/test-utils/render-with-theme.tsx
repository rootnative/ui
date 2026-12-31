import { ThemeProvider } from '@rootnative/core'
import type { IconResolver, ThemeProviderProps } from '@rootnative/core'
import { darkTheme } from '@rootnative/core/material'
import { render, type RenderOptions } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import { testMdiResolver } from './mdi-resolver'

export interface RenderWithThemeOptions extends Omit<RenderOptions, 'wrapper'> {
  /**
   * The theme of the provider: any theme, a `{ light, dark }` pair, or `'dark'`
   * for the MD3 dark theme. With none, each component uses its own default.
   */
  theme?: ThemeProviderProps['theme'] | 'dark'
  /** Which theme of a pair to use. Without it, the pair follows the OS. */
  mode?: ThemeProviderProps['mode']
  /**
   * Icon resolver wired into `ThemeProvider` for the render. Defaults to the
   * MDI resolver, as in an Expo app. Pass `null` to render with no resolver.
   */
  iconResolver?: IconResolver | null
}

export function renderWithTheme(
  ui: ReactElement,
  options?: RenderWithThemeOptions,
) {
  const { theme, mode, iconResolver, ...renderOptions } = options ?? {}
  const themeValue = theme === 'dark' ? darkTheme : theme
  const resolver =
    iconResolver === undefined ? testMdiResolver : (iconResolver ?? undefined)

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <ThemeProvider theme={themeValue} mode={mode} iconResolver={resolver}>
      {children}
    </ThemeProvider>
  )

  return render(ui, {
    wrapper,
    ...renderOptions,
  })
}
