import { lightTheme } from '@rootnative/core/material'
import { renderSettled, renderWithTheme } from '@rootnative/utils/test'
import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { NavigationBar } from '../navigation-bar'
import type { NavigationBarItem } from '../navigation-bar'

const ITEMS: NavigationBarItem[] = [
  { value: 'home', label: 'Home', icon: 'home-outline' },
  { value: 'search', label: 'Search', icon: 'magnify' },
  { value: 'library', label: 'Library', icon: 'bookshelf' },
]

function renderBar(
  props?: Partial<React.ComponentProps<typeof NavigationBar>>,
) {
  return renderWithTheme(
    <NavigationBar items={ITEMS} testID="nav" {...props} />,
  )
}

describe('NavigationBar', () => {
  it('renders every destination and activates the first one by default', () => {
    renderBar()

    expect(screen.getByText('Home')).toBeTruthy()
    expect(screen.getByText('Search')).toBeTruthy()
    expect(
      screen.getByRole('tab', { name: 'Home' }).props.accessibilityState,
    ).toMatchObject({ selected: true })
    expect(
      screen.getByRole('tab', { name: 'Search' }).props.accessibilityState,
    ).toMatchObject({ selected: false })
  })

  it('starts on defaultValue when one is given', () => {
    renderBar({ defaultValue: 'search' })
    expect(
      screen.getByRole('tab', { name: 'Search' }).props.accessibilityState,
    ).toMatchObject({ selected: true })
  })

  it('moves the active destination on press and reports the new value', () => {
    const onValueChange = jest.fn()
    renderBar({ onValueChange })

    fireEvent.press(screen.getByRole('tab', { name: 'Library' }))
    expect(onValueChange).toHaveBeenCalledWith('library')
    expect(
      screen.getByRole('tab', { name: 'Library' }).props.accessibilityState,
    ).toMatchObject({ selected: true })
  })

  it('does not respond while a destination is disabled', () => {
    const onValueChange = jest.fn()
    renderBar({
      items: [ITEMS[0], { ...ITEMS[1], disabled: true }],
      onValueChange,
    })

    const item = screen.getByRole('tab', { name: 'Search' })
    expect(item.props.accessibilityState).toMatchObject({ disabled: true })
    fireEvent.press(item)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('is a navigation landmark around a named tablist', () => {
    renderBar({ accessibilityLabel: 'Main navigation' })
    expect(screen.getByTestId('nav').props.role).toBe('navigation')
    const tablist = screen.getByTestId('nav-tablist')
    expect(tablist.props.role).toBe('tablist')
    expect(tablist.props.accessibilityLabel).toBe('Main navigation')
  })

  it('takes a role from the props', () => {
    renderBar({ role: 'tablist' })
    expect(screen.getByTestId('nav').props.role).toBe('tablist')
  })
})

describe('NavigationBar — controlled', () => {
  it('never moves itself when the value is driven from outside', () => {
    const onValueChange = jest.fn()
    renderBar({ value: 'home', onValueChange })

    fireEvent.press(screen.getByRole('tab', { name: 'Search' }))
    expect(onValueChange).toHaveBeenCalledWith('search')
    expect(
      screen.getByRole('tab', { name: 'Home' }).props.accessibilityState,
    ).toMatchObject({ selected: true })
    expect(
      screen.getByRole('tab', { name: 'Search' }).props.accessibilityState,
    ).toMatchObject({ selected: false })
  })
})

describe('NavigationBar — indicator', () => {
  it('shows the active pill and hides the inactive ones', () => {
    renderBar()

    const active = StyleSheet.flatten(
      screen.getByTestId('nav-item-home-indicator').props.style,
    )
    expect(active.opacity).toBe(1)
    expect(active.backgroundColor).toBe(lightTheme.colors.secondaryContainer)
    expect(active.borderRadius).toBe(lightTheme.shape.cornerFull)

    const inactive = StyleSheet.flatten(
      screen.getByTestId('nav-item-search-indicator').props.style,
    )
    expect(inactive.opacity).toBe(0)
  })

  // MD3: the 56 dp pill grows its width from 0 around its center.
  function indicatorBox(value: string) {
    const style = StyleSheet.flatten(
      screen.getByTestId(`nav-item-${value}-indicator`).props.style,
    )
    return { width: style.width, left: style.left }
  }

  it('sizes the active pill at 56 dp and the inactive ones at 0, centred', () => {
    renderSettled(<NavigationBar items={ITEMS} testID="nav" />)
    expect(indicatorBox('home')).toEqual({ width: 56, left: 0 })
    expect(indicatorBox('search')).toEqual({ width: 0, left: 28 })
  })

  it('moves to the pressed destination', () => {
    // `renderSettled` rather than `renderBar`: the press is its own render pass
    // and runs the worklet before its effect writes the new progress, so the
    // animated style only catches up on the pass `flush()` adds.
    const { flush } = renderSettled(
      <NavigationBar items={ITEMS} testID="nav" />,
    )
    fireEvent.press(screen.getByRole('tab', { name: 'Search' }))
    flush()

    expect(
      StyleSheet.flatten(
        screen.getByTestId('nav-item-search-indicator').props.style,
      ).opacity,
    ).toBe(1)
    expect(
      StyleSheet.flatten(
        screen.getByTestId('nav-item-home-indicator').props.style,
      ).opacity,
    ).toBe(0)
    expect(indicatorBox('search')).toEqual({ width: 56, left: 0 })
    expect(indicatorBox('home')).toEqual({ width: 0, left: 28 })
  })
})

describe('NavigationBar — label visibility', () => {
  it('shows every label by default', () => {
    renderBar()
    expect(screen.getByText('Home')).toBeTruthy()
    expect(screen.getByText('Search')).toBeTruthy()
    expect(screen.getByText('Library')).toBeTruthy()
  })

  it('renders no labels at all with labelVisibility="never"', () => {
    renderBar({ labelVisibility: 'never' })
    expect(screen.queryByText('Home')).toBeNull()
    expect(screen.queryByText('Search')).toBeNull()
  })

  it('fades the inactive labels out with labelVisibility="selected"', () => {
    renderBar({ labelVisibility: 'selected' })

    expect(
      StyleSheet.flatten(screen.getByText('Home').props.style).opacity,
    ).toBe(1)
    expect(
      StyleSheet.flatten(screen.getByText('Search').props.style).opacity,
    ).toBe(0)
  })

  it('keeps the screen-reader name when the label is hidden', () => {
    renderBar({ labelVisibility: 'never' })
    expect(screen.getByRole('tab', { name: 'Home' })).toBeTruthy()
  })

  // A one-line label in a fifth of the bar ends in "…" at a large text
  // size, so its scale stops at 1.3.
  it.each(['always', 'selected'] as const)(
    'caps the text scale of each label at 1.3 (%s)',
    (labelVisibility) => {
      renderBar({ labelVisibility })
      for (const label of ['Home', 'Search', 'Library']) {
        expect(screen.getByText(label).props.maxFontSizeMultiplier).toBe(1.3)
      }
    },
  )
})

describe('NavigationBar — tokens', () => {
  it('applies the MD3 colors', () => {
    renderBar()

    const active = StyleSheet.flatten(screen.getByText('Home').props.style)
    expect(active.color).toBe(lightTheme.colors.secondary)
    expect(active.fontSize).toBe(lightTheme.typography.labelMedium.fontSize)

    const inactive = StyleSheet.flatten(screen.getByText('Search').props.style)
    expect(inactive.color).toBe(lightTheme.colors.onSurfaceVariant)

    expect(
      StyleSheet.flatten(screen.getByTestId('nav').props.style).backgroundColor,
    ).toBe(lightTheme.colors.surfaceContainer)
  })

  it('is 80dp tall and splits the row equally between destinations', () => {
    renderBar()

    const item = StyleSheet.flatten(
      screen.getByRole('tab', { name: 'Home' }).props.style,
    )
    expect(item.flexBasis).toBe(0)
    expect(item.flexGrow).toBe(1)
  })
})

describe('NavigationBar — overrides', () => {
  it('honours the color overrides', () => {
    renderBar({
      containerColor: '#101010',
      contentColor: '#202020',
      selectedContentColor: '#303030',
      indicatorColor: '#404040',
    })

    expect(
      StyleSheet.flatten(screen.getByTestId('nav').props.style).backgroundColor,
    ).toBe('#101010')
    expect(StyleSheet.flatten(screen.getByText('Home').props.style).color).toBe(
      '#303030',
    )
    expect(
      StyleSheet.flatten(screen.getByText('Search').props.style).color,
    ).toBe('#202020')
    expect(
      StyleSheet.flatten(
        screen.getByTestId('nav-item-home-indicator').props.style,
      ).backgroundColor,
    ).toBe('#404040')
  })

  it('applies labelStyle to the label only', () => {
    renderBar({ labelStyle: { fontWeight: '700' } })
    expect(
      StyleSheet.flatten(screen.getByText('Home').props.style).fontWeight,
    ).toBe('700')
  })
})
