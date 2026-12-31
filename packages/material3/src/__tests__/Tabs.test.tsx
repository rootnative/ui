import { lightTheme } from '@rootnative/core/material'
import type { SharedValue } from '@rootnative/inertia'
import { renderSettled, renderWithTheme } from '@rootnative/utils/test'
import { fireEvent, screen } from '@testing-library/react-native'
import { I18nManager, Platform, ScrollView, StyleSheet } from 'react-native'
import { Tabs } from '../tabs'
import type { TabItem } from '../tabs'

const ITEMS: TabItem[] = [
  { value: 'flights', label: 'Flights' },
  { value: 'trips', label: 'Trips' },
  { value: 'explore', label: 'Explore' },
]

function renderTabs(props?: Partial<React.ComponentProps<typeof Tabs>>) {
  return renderWithTheme(<Tabs items={ITEMS} testID="tabs" {...props} />)
}

/**
 * Feed the row the geometry the indicator is placed from. Two layout events
 * per tab: the tab's width (from the pressable) and its content width — firing
 * on the label finds the content view, which is the nearest ancestor with an
 * `onLayout`. No `x`: the row adds up the widths.
 */
function layOutTab(name: string, width: number, content: number) {
  fireEvent(screen.getByRole('tab', { name }), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width, height: 48 } },
  })
  fireEvent(screen.getByText(name), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: content, height: 20 } },
  })
}

function layOutRow() {
  layOutTab('Flights', 120, 60)
  layOutTab('Trips', 120, 40)
  layOutTab('Explore', 120, 70)
}

/** The row that holds the tabs, the divider and the indicator. */
function rowNode() {
  let node = screen.getByTestId('tabs-divider').parent
  while (
    node &&
    StyleSheet.flatten(node.props.style)?.flexDirection !== 'row'
  ) {
    node = node.parent
  }
  if (!node) throw new Error('no row above the divider')
  return node
}

function indicatorTransform() {
  return StyleSheet.flatten(screen.getByTestId('tabs-indicator').props.style)
    .transform
}

describe('Tabs', () => {
  it('renders every tab and activates the first one by default', () => {
    renderTabs()

    expect(screen.getByText('Flights')).toBeTruthy()
    expect(screen.getByText('Trips')).toBeTruthy()
    expect(
      screen.getByRole('tab', { name: 'Flights' }).props.accessibilityState,
    ).toMatchObject({ selected: true })
    expect(
      screen.getByRole('tab', { name: 'Trips' }).props.accessibilityState,
    ).toMatchObject({ selected: false })
  })

  it('starts on defaultValue when one is given', () => {
    renderTabs({ defaultValue: 'trips' })
    expect(
      screen.getByRole('tab', { name: 'Trips' }).props.accessibilityState,
    ).toMatchObject({ selected: true })
  })

  it('moves the active tab on press and reports the new value', () => {
    const onValueChange = jest.fn()
    renderTabs({ onValueChange })

    fireEvent.press(screen.getByRole('tab', { name: 'Explore' }))
    expect(onValueChange).toHaveBeenCalledWith('explore')
    expect(
      screen.getByRole('tab', { name: 'Explore' }).props.accessibilityState,
    ).toMatchObject({ selected: true })
  })

  it('does not respond while an item is disabled', () => {
    const onValueChange = jest.fn()
    renderTabs({
      items: [ITEMS[0], { ...ITEMS[1], disabled: true }],
      onValueChange,
    })

    const tab = screen.getByRole('tab', { name: 'Trips' })
    expect(tab.props.accessibilityState).toMatchObject({ disabled: true })
    fireEvent.press(tab)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('draws the bottom divider unless it is turned off', () => {
    renderTabs()
    expect(screen.getByTestId('tabs-divider')).toBeTruthy()

    screen.unmount()
    renderTabs({ showDivider: false })
    expect(screen.queryByTestId('tabs-divider')).toBeNull()
  })

  it('reports role="tablist" on the row', () => {
    renderTabs({ accessibilityLabel: 'Sections' })
    const row = screen.getByTestId('tabs')
    expect(row.props.role).toBe('tablist')
    expect(row.props.accessibilityLabel).toBe('Sections')
  })
})

describe('Tabs — controlled', () => {
  it('never moves itself when the value is driven from outside', () => {
    const onValueChange = jest.fn()
    renderTabs({ value: 'flights', onValueChange })

    fireEvent.press(screen.getByRole('tab', { name: 'Trips' }))
    expect(onValueChange).toHaveBeenCalledWith('trips')
    expect(
      screen.getByRole('tab', { name: 'Flights' }).props.accessibilityState,
    ).toMatchObject({ selected: true })
    expect(
      screen.getByRole('tab', { name: 'Trips' }).props.accessibilityState,
    ).toMatchObject({ selected: false })
  })
})

describe('Tabs — indicator', () => {
  it('stays unmounted until the active tab has been measured', () => {
    renderTabs()
    expect(screen.queryByTestId('tabs-indicator')).toBeNull()

    layOutRow()
    expect(screen.getByTestId('tabs-indicator')).toBeTruthy()
  })

  it('matches the label width and centres under the tab on a primary row', () => {
    renderTabs()
    layOutRow()

    const style = StyleSheet.flatten(
      screen.getByTestId('tabs-indicator').props.style,
    )
    // 60dp of label, centred in a 120dp tab starting at 0.
    expect(style.width).toBe(60)
    expect(style.transform).toEqual([{ translateX: 30 }])
    expect(style.height).toBe(3)
    expect(style.backgroundColor).toBe(lightTheme.colors.primary)
  })

  it('never shrinks below the 24dp minimum', () => {
    renderTabs()
    layOutTab('Flights', 120, 8)

    const style = StyleSheet.flatten(
      screen.getByTestId('tabs-indicator').props.style,
    )
    expect(style.width).toBe(24)
    expect(style.transform).toEqual([{ translateX: 48 }])
  })

  it('spans the whole tab on a secondary row, at 2dp', () => {
    renderTabs({ variant: 'secondary', defaultValue: 'trips' })
    layOutRow()

    const style = StyleSheet.flatten(
      screen.getByTestId('tabs-indicator').props.style,
    )
    expect(style.width).toBe(120)
    expect(style.transform).toEqual([{ translateX: 120 }])
    expect(style.height).toBe(2)
  })

  // MD3 caps the primary indicator on its top edge only and leaves the
  // secondary one a plain rule. Rounding all four corners of either would lift
  // it off the tab it marks.
  it('rounds the top edge of a primary indicator and nothing else', () => {
    renderTabs()
    layOutRow()

    const style = StyleSheet.flatten(
      screen.getByTestId('tabs-indicator').props.style,
    )
    expect(style.borderTopLeftRadius).toBe(3)
    expect(style.borderTopRightRadius).toBe(3)
    expect(style.borderRadius).toBeUndefined()
    expect(style.borderBottomLeftRadius).toBeUndefined()
    expect(style.borderBottomRightRadius).toBeUndefined()
  })

  it('leaves a secondary indicator square', () => {
    renderTabs({ variant: 'secondary' })
    layOutRow()

    const style = StyleSheet.flatten(
      screen.getByTestId('tabs-indicator').props.style,
    )
    expect(style.borderTopLeftRadius).toBe(0)
    expect(style.borderTopRightRadius).toBe(0)
  })

  it('follows the selection', () => {
    // `renderSettled` rather than `renderTabs`: the press is its own render pass
    // and runs the worklet before its effect writes the new progress, so without
    // the pass `flush()` adds this asserts the geometry of the tab that was just
    // deselected.
    const { flush } = renderSettled(<Tabs items={ITEMS} testID="tabs" />)
    layOutRow()
    fireEvent.press(screen.getByRole('tab', { name: 'Explore' }))
    flush()

    const style = StyleSheet.flatten(
      screen.getByTestId('tabs-indicator').props.style,
    )
    expect(style.width).toBe(70)
    // 240 tab start + (120 - 70) / 2.
    expect(style.transform).toEqual([{ translateX: 265 }])
  })
})

describe('Tabs — tokens', () => {
  it('applies the MD3 primary colors', () => {
    renderTabs()

    const active = StyleSheet.flatten(screen.getByText('Flights').props.style)
    expect(active.color).toBe(lightTheme.colors.primary)
    expect(active.fontSize).toBe(lightTheme.typography.titleSmall.fontSize)

    const inactive = StyleSheet.flatten(screen.getByText('Trips').props.style)
    expect(inactive.color).toBe(lightTheme.colors.onSurfaceVariant)

    expect(
      StyleSheet.flatten(screen.getByTestId('tabs').props.style)
        .backgroundColor,
    ).toBe(lightTheme.colors.surface)
  })

  it('activates with onSurface on a secondary row', () => {
    renderTabs({ variant: 'secondary' })
    expect(
      StyleSheet.flatten(screen.getByText('Flights').props.style).color,
    ).toBe(lightTheme.colors.onSurface)
  })

  it('is 48dp tall, and 64dp when a primary tab stacks an icon over its label', () => {
    renderTabs()
    expect(
      StyleSheet.flatten(
        screen.getByRole('tab', { name: 'Flights' }).props.style,
      ).minHeight,
    ).toBe(48)

    screen.unmount()
    renderTabs({
      items: [{ value: 'flights', label: 'Flights', icon: 'airplane' }],
    })
    expect(
      StyleSheet.flatten(
        screen.getByRole('tab', { name: 'Flights' }).props.style,
      ).minHeight,
    ).toBe(64)
  })

  it('keeps a secondary tab at 48dp with its icon inline', () => {
    renderTabs({
      variant: 'secondary',
      items: [{ value: 'flights', label: 'Flights', icon: 'airplane' }],
    })
    expect(
      StyleSheet.flatten(
        screen.getByRole('tab', { name: 'Flights' }).props.style,
      ).minHeight,
    ).toBe(48)
  })

  it('divides the row equally when fixed and floors tab width when scrollable', () => {
    renderTabs()
    expect(
      StyleSheet.flatten(screen.getByRole('tab', { name: 'Trips' }).props.style)
        .flexBasis,
    ).toBe(0)

    screen.unmount()
    renderTabs({ scrollable: true })
    const style = StyleSheet.flatten(
      screen.getByRole('tab', { name: 'Trips' }).props.style,
    )
    expect(style.minWidth).toBe(90)
    expect(style.flexBasis).toBeUndefined()
  })
})

describe('Tabs — scrollable edge padding', () => {
  function rowStyle() {
    return StyleSheet.flatten(rowNode().props.style)
  }

  // The divider is absolute inside the row, so it spans the row's padding.
  // Padding on the scroll content instead starts the divider after it.
  it('pads the row, not the scroll content, so the divider spans the padding', () => {
    renderTabs({ scrollable: true, edgePadding: 16 })

    expect(rowStyle()).toMatchObject({ paddingHorizontal: 16, flexGrow: 1 })
    const content = StyleSheet.flatten(
      screen.UNSAFE_getByType(ScrollView).props.contentContainerStyle,
    )
    expect(content.paddingHorizontal).toBeUndefined()
    expect(content.flexGrow).toBe(1)
  })

  it('defaults the edge padding to 52dp', () => {
    renderTabs({ scrollable: true })
    expect(rowStyle().paddingHorizontal).toBe(52)
  })

  it('leaves a fixed row unpadded', () => {
    renderTabs({ edgePadding: 16 })
    expect(rowStyle().paddingHorizontal).toBeUndefined()
    expect(rowStyle().flexGrow).toBeUndefined()
  })
})

// react-native-web fires `onLayout` on a change of size only, so a tab that
// moves and keeps its size sends no new event. These tests send none after the
// move either: the indicator must follow from the widths alone.
describe('Tabs — tab offsets', () => {
  it('follows a new edge padding with no new layout event', () => {
    const tabs = (edgePadding: number) => (
      <Tabs
        items={ITEMS}
        testID="tabs"
        scrollable
        edgePadding={edgePadding}
        defaultValue="trips"
      />
    )
    const { rerender } = renderSettled(tabs(24))
    layOutRow()
    // 24 + 120 + (120 - 40) / 2.
    expect(indicatorTransform()).toEqual([{ translateX: 184 }])

    rerender(tabs(72))
    expect(indicatorTransform()).toEqual([{ translateX: 232 }])
  })

  it('follows an earlier tab that changes size', () => {
    const { flush } = renderSettled(
      <Tabs
        items={ITEMS}
        testID="tabs"
        scrollable
        edgePadding={16}
        defaultValue="explore"
      />,
    )
    layOutRow()
    // 16 + 240 + (120 - 70) / 2.
    expect(indicatorTransform()).toEqual([{ translateX: 281 }])

    layOutTab('Flights', 160, 80)
    flush()
    expect(indicatorTransform()).toEqual([{ translateX: 321 }])
  })

  it('waits for every tab before the active one', () => {
    renderTabs({ defaultValue: 'explore' })
    layOutTab('Explore', 120, 70)
    layOutTab('Flights', 120, 60)
    expect(screen.queryByTestId('tabs-indicator')).toBeNull()

    layOutTab('Trips', 120, 40)
    expect(indicatorTransform()).toEqual([{ translateX: 265 }])
  })

  describe('RTL', () => {
    const original = I18nManager.isRTL
    afterEach(() => {
      Object.defineProperty(I18nManager, 'isRTL', {
        value: original,
        configurable: true,
      })
    })

    it('counts the offsets back from the right edge of the row', () => {
      Object.defineProperty(I18nManager, 'isRTL', {
        value: true,
        configurable: true,
      })
      renderTabs({ scrollable: true, edgePadding: 16, defaultValue: 'trips' })
      layOutRow()
      expect(screen.queryByTestId('tabs-indicator')).toBeNull()

      fireEvent(rowNode(), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 500, height: 48 } },
      })
      // Trips starts at 500 - 16 - 240 = 244, then (120 - 40) / 2.
      expect(indicatorTransform()).toEqual([{ translateX: 284 }])
    })

    // React Native applies `left` to the right side in RTL, and `translateX`
    // is physical. So the indicator takes `right: 0`, which is the physical
    // left edge there. With `left: 0` it started at the right edge and the
    // offset moved it out of the row.
    it('starts the indicator at the physical left edge of the row', () => {
      Object.defineProperty(I18nManager, 'isRTL', {
        value: true,
        configurable: true,
      })
      renderTabs()
      layOutRow()
      fireEvent(rowNode(), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 48 } },
      })
      const style = StyleSheet.flatten(
        screen.getByTestId('tabs-indicator').props.style,
      )
      expect(style.right).toBe(0)
      expect(style.left).toBeUndefined()
    })
  })
})

// iOS and Android take a `scrollTo` offset from the left edge of the content,
// in RTL too. Only a browser in RTL needs another value: the `web` suite
// covers it.
describe('Tabs — scroll to the selected tab', () => {
  const os = Platform.OS
  const wasRTL = I18nManager.isRTL
  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: os, configurable: true })
    Object.defineProperty(I18nManager, 'isRTL', {
      value: wasRTL,
      configurable: true,
    })
  })

  // 16 + 200 + 120 + 120 + 16 = 472 wide in a 200 viewport.
  function scrollToTrips() {
    const scrollTo = jest.spyOn(
      ScrollView.prototype as unknown as { scrollTo: () => void },
      'scrollTo',
    )
    scrollTo.mockClear()
    renderTabs({ scrollable: true, edgePadding: 16, defaultValue: 'trips' })
    const scrollView = screen.UNSAFE_getByType(ScrollView)
    fireEvent(scrollView, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 48 } },
    })
    fireEvent(scrollView, 'contentSizeChange', 472, 48)
    layOutTab('Flights', 200, 60)
    layOutTab('Trips', 120, 40)
    layOutTab('Explore', 120, 70)
    fireEvent(rowNode(), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 472, height: 48 } },
    })
    return scrollTo
  }

  it('centres the selected tab in LTR', () => {
    // 16 + 200 + 120 / 2 - 200 / 2.
    expect(scrollToTrips()).toHaveBeenLastCalledWith({
      x: 176,
      animated: false,
    })
  })

  it.each(['ios', 'android'])(
    'scrolls to the offset from the left edge on %s in RTL',
    (platform) => {
      Object.defineProperty(Platform, 'OS', {
        value: platform,
        configurable: true,
      })
      Object.defineProperty(I18nManager, 'isRTL', {
        value: true,
        configurable: true,
      })
      // Trips starts at 472 - 16 - 200 - 120 = 136, then 120 / 2 - 200 / 2.
      expect(scrollToTrips()).toHaveBeenLastCalledWith({
        x: 96,
        animated: false,
      })
    },
  )
})

describe('Tabs — overrides', () => {
  it('honours the color overrides', () => {
    renderTabs({
      containerColor: '#101010',
      contentColor: '#202020',
      selectedContentColor: '#303030',
      indicatorColor: '#404040',
    })
    layOutRow()

    expect(
      StyleSheet.flatten(screen.getByTestId('tabs').props.style)
        .backgroundColor,
    ).toBe('#101010')
    expect(
      StyleSheet.flatten(screen.getByText('Flights').props.style).color,
    ).toBe('#303030')
    expect(
      StyleSheet.flatten(screen.getByText('Trips').props.style).color,
    ).toBe('#202020')
    expect(
      StyleSheet.flatten(screen.getByTestId('tabs-indicator').props.style)
        .backgroundColor,
    ).toBe('#404040')
  })

  it('applies labelStyle to the label only', () => {
    renderTabs({ labelStyle: { fontWeight: '700' } })
    expect(
      StyleSheet.flatten(screen.getByText('Flights').props.style).fontWeight,
    ).toBe('700')
  })
})

describe('Tabs — position', () => {
  // The Jest mock evaluates worklets once per render, so a plain `{ value }`
  // stub stands in for the pager's shared value.
  function positionAt(value: number): SharedValue<number> {
    return { value } as SharedValue<number>
  }

  function indicatorStyle() {
    return StyleSheet.flatten(screen.getByTestId('tabs-indicator').props.style)
  }

  it('places the indicator between the two tabs on each side of the position', () => {
    const { flush } = renderSettled(
      <Tabs items={ITEMS} testID="tabs" position={positionAt(0.5)} />,
    )
    layOutRow()
    flush()

    // Flights: 0 + (120 - 60) / 2 = 30 wide 60. Trips: 120 + (120 - 40) / 2
    // = 160 wide 40. Halfway: 95 wide 50.
    const style = indicatorStyle()
    expect(style.width).toBe(50)
    expect(style.transform).toEqual([{ translateX: 95 }])
  })

  it('spans whole tabs on a secondary row', () => {
    const { flush } = renderSettled(
      <Tabs
        items={ITEMS}
        variant="secondary"
        testID="tabs"
        position={positionAt(1.5)}
      />,
    )
    layOutRow()
    flush()

    const style = indicatorStyle()
    expect(style.width).toBe(120)
    expect(style.transform).toEqual([{ translateX: 180 }])
  })

  it('clamps a position past the last tab', () => {
    const { flush } = renderSettled(
      <Tabs items={ITEMS} testID="tabs" position={positionAt(5)} />,
    )
    layOutRow()
    flush()

    const style = indicatorStyle()
    expect(style.width).toBe(70)
    expect(style.transform).toEqual([{ translateX: 265 }])
  })

  it('falls back to the active tab while a neighbour is not measured', () => {
    const { flush } = renderSettled(
      <Tabs items={ITEMS} testID="tabs" position={positionAt(0.5)} />,
    )
    layOutTab('Flights', 120, 60)
    flush()

    const style = indicatorStyle()
    expect(style.width).toBe(60)
    expect(style.transform).toEqual([{ translateX: 30 }])
  })
})
