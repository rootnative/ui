import { ThemeProvider } from '@rootnative/core'
import type { IconResolver, ThemeProviderProps } from '@rootnative/core'
import { render, type RenderOptions } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import { testMdiResolver } from './mdi-resolver'

export interface RenderWithThemeOptions extends Omit<RenderOptions, 'wrapper'> {
  /**
   * The theme of the provider: any theme, or a `{ light, dark }` pair. With
   * none, each component uses its own default.
   */
  theme?: ThemeProviderProps['theme']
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
  const resolver =
    iconResolver === undefined ? testMdiResolver : (iconResolver ?? undefined)

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    // No `theme` prop for no theme: the provider warns about `undefined`.
    <ThemeProvider
      {...(theme && { theme })}
      mode={mode}
      iconResolver={resolver}
    >
      {children}
    </ThemeProvider>
  )

  return render(ui, {
    wrapper,
    ...renderOptions,
  })
}
