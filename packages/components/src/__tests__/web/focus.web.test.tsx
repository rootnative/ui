/**
 * DOM-level tests for the things only a browser has: keyboard focus order and
 * the `aria-*` attributes that describe one element in terms of another.
 *
 * These belong here rather than in the native project for the same reason
 * `aria.web.test.tsx` does — but the failure mode is worse. `useFocusTrap` is
 * the one piece of the library with **no** native behaviour at all: every
 * effect in it returns early unless `Platform.OS === 'web'`. A test under the
 * `react-native` preset would assert on a hook that deliberately did nothing.
 *
 * The portal-mounted surfaces here (Dialog, Menu) are the ones the earlier web
 * pass left to Playwright. Dialog needs no measurement, so it renders and
 * traps under jsdom exactly as it does in a browser. Menu's surface mounts but
 * never resolves a position, because `useAnchorPosition` waits on an
 * `onLayout` that jsdom's missing `ResizeObserver` never fires — its items are
 * in the DOM and keyboard-reachable, which is all these tests read.
 */
import type { SharedValue } from '@rootnative/inertia'
import { act, fireEvent, screen } from '@testing-library/react'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { AppBar } from '../../appbar'
import { BottomAppBar } from '../../bottom-app-bar'
import { BottomSheet } from '../../bottom-sheet'
import { Button } from '../../button'
import { Checkbox } from '../../checkbox'
import { Dialog } from '../../dialog'
import { IconButton } from '../../icon-button'
import { ListItem } from '../../list'
import { Menu } from '../../menu'
import { PortalHost } from '../../portal/PortalHost'
import { Radio } from '../../radio'
import { SearchBar } from '../../search-bar'
import { SearchView } from '../../search-view'
import { Slider } from '../../slider'
import { Switch } from '../../switch'
import { TextField } from '../../text-field'
import { Toolbar } from '../../toolbar'
import { Tooltip } from '../../tooltip'
import { renderWeb, renderWebSettled } from './render-web'

/** Escape and Tab are handled on `document` in the capture phase. */
function press(key: string, init?: KeyboardEventInit) {
  fireEvent.keyDown(document, { key, ...init })
}

describe('Dialog focus trap', () => {
  it('moves focus to the first focusable element inside the surface', () => {
    renderWeb(
      <PortalHost>
        <Dialog visible onDismiss={() => {}}>
          <Dialog.Title>Reset settings?</Dialog.Title>
          <Dialog.Actions>
            <Button variant="text">Cancel</Button>
            <Button variant="text">Reset</Button>
          </Dialog.Actions>
        </Dialog>
      </PortalHost>,
    )

    expect(document.activeElement?.textContent).toBe('Cancel')
  })

  it('takes focus itself when nothing inside is focusable', () => {
    renderWeb(
      <PortalHost>
        <Dialog visible onDismiss={() => {}}>
          <Dialog.Title>Working</Dialog.Title>
          <Dialog.Content>Please wait.</Dialog.Content>
        </Dialog>
      </PortalHost>,
    )

    const surface = screen.getByRole('dialog')
    expect(document.activeElement).toBe(surface)
    expect(surface.getAttribute('tabindex')).toBe('-1')
  })

  it('cycles Tab within the surface instead of leaving it', () => {
    renderWeb(
      <PortalHost>
        <Button>Behind</Button>
        <Dialog visible onDismiss={() => {}}>
          <Dialog.Title>Reset settings?</Dialog.Title>
          <Dialog.Actions>
            <Button variant="text">Cancel</Button>
            <Button variant="text">Reset</Button>
          </Dialog.Actions>
        </Dialog>
      </PortalHost>,
    )

    expect(document.activeElement?.textContent).toBe('Cancel')
    press('Tab')
    expect(document.activeElement?.textContent).toBe('Reset')
    // The wrap is the whole point: without the trap this lands on "Behind".
    press('Tab')
    expect(document.activeElement?.textContent).toBe('Cancel')
    press('Tab', { shiftKey: true })
    expect(document.activeElement?.textContent).toBe('Reset')
  })

  it('dismisses on Escape', () => {
    const onDismiss = jest.fn()
    renderWeb(
      <PortalHost>
        <Dialog visible onDismiss={onDismiss}>
          <Dialog.Title>Reset settings?</Dialog.Title>
        </Dialog>
      </PortalHost>,
    )

    press('Escape')
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('ignores Escape when the dialog is not dismissable', () => {
    const onDismiss = jest.fn()
    renderWeb(
      <PortalHost>
        <Dialog visible dismissable={false} onDismiss={onDismiss}>
          <Dialog.Title>Accept the terms</Dialog.Title>
        </Dialog>
      </PortalHost>,
    )

    press('Escape')
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('returns focus to whatever held it before the dialog opened', () => {
    function Host({ visible }: { visible: boolean }) {
      return (
        <PortalHost>
          <Button>Open</Button>
          <Dialog visible={visible} onDismiss={() => {}}>
            <Dialog.Title>Reset settings?</Dialog.Title>
            <Dialog.Actions>
              <Button variant="text">Cancel</Button>
            </Dialog.Actions>
          </Dialog>
        </PortalHost>
      )
    }

    const { rerender } = renderWeb(<Host visible={false} />)
    const trigger = screen
      .getByText('Open')
      .closest('[tabindex]') as HTMLElement
    // RNW's Pressable tracks its own focus state, so a real `.focus()` is a
    // React state update and has to be acted on.
    act(() => trigger.focus())
    expect(document.activeElement).toBe(trigger)

    rerender(<Host visible />)
    expect(document.activeElement?.textContent).toBe('Cancel')

    rerender(<Host visible={false} />)
    expect(document.activeElement).toBe(trigger)
  })

  it('names itself from the headline', () => {
    renderWeb(
      <PortalHost>
        <Dialog visible onDismiss={() => {}}>
          <Dialog.Title>Reset settings?</Dialog.Title>
        </Dialog>
      </PortalHost>,
    )

    expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe(
      'Reset settings?',
    )
  })
})

/**
 * A surface can take the focus while it is still outside the window, and a
 * plain `focus()` then scrolls the whole page to show it. jsdom has no layout,
 * so no scroll is visible here. The tests read the options of each focus
 * call that the trap makes.
 */
describe('a focus trap moves the focus without a scroll', () => {
  let focusSpy: jest.SpyInstance

  beforeEach(() => {
    focusSpy = jest.spyOn(HTMLElement.prototype, 'focus')
  })

  afterEach(() => {
    focusSpy.mockRestore()
  })

  /** The options of each focus call on one element. */
  function focusOptionsOf(element: Element | null) {
    return focusSpy.mock.calls
      .filter((_, index) => focusSpy.mock.contexts[index] === element)
      .map(([options]) => options)
  }

  it('on entry, to the first focusable element', () => {
    renderWeb(
      <PortalHost>
        <Dialog visible onDismiss={() => {}}>
          <Dialog.Title>Reset settings?</Dialog.Title>
          <Dialog.Actions>
            <Button variant="text">Cancel</Button>
          </Dialog.Actions>
        </Dialog>
      </PortalHost>,
    )

    expect(document.activeElement?.textContent).toBe('Cancel')
    expect(focusOptionsOf(document.activeElement)).toEqual([
      { preventScroll: true },
    ])
  })

  it('on entry, to a surface with nothing focusable', () => {
    renderWeb(
      <PortalHost>
        <Dialog visible onDismiss={() => {}}>
          <Dialog.Title>Working</Dialog.Title>
          <Dialog.Content>Please wait.</Dialog.Content>
        </Dialog>
      </PortalHost>,
    )

    expect(focusOptionsOf(screen.getByRole('dialog'))).toEqual([
      { preventScroll: true },
    ])
  })

  it('on return, to the control that opened the surface', () => {
    function Host({ visible }: { visible: boolean }) {
      return (
        <PortalHost>
          <Button>Open</Button>
          <Dialog visible={visible} onDismiss={() => {}}>
            <Dialog.Title>Reset settings?</Dialog.Title>
            <Dialog.Actions>
              <Button variant="text">Cancel</Button>
            </Dialog.Actions>
          </Dialog>
        </PortalHost>
      )
    }

    const { rerender } = renderWeb(<Host visible={false} />)
    const trigger = screen
      .getByText('Open')
      .closest('[tabindex]') as HTMLElement
    act(() => trigger.focus())
    rerender(<Host visible />)
    focusSpy.mockClear()

    rerender(<Host visible={false} />)

    expect(document.activeElement).toBe(trigger)
    expect(focusOptionsOf(trigger)).toEqual([{ preventScroll: true }])
  })

  // From the second open, a BottomSheet knows its height and starts its slide
  // in below the window, so this is where a plain focus moved the page.
  it('on the second open of a BottomSheet', () => {
    function Host({ visible }: { visible: boolean }) {
      return (
        <PortalHost>
          <BottomSheet visible={visible} onDismiss={() => {}}>
            <Button>Apply</Button>
          </BottomSheet>
        </PortalHost>
      )
    }

    const { rerender } = renderWeb(<Host visible />)
    rerender(<Host visible={false} />)
    focusSpy.mockClear()

    rerender(<Host visible />)

    const sheet = screen.getByRole('dialog')
    expect(document.activeElement).toBe(sheet)
    expect(focusOptionsOf(sheet)).toEqual([{ preventScroll: true }])
  })
})

// The sheet takes the focus itself, not its drag handle. Safari takes a script
// focus after a tap as visible, so the handle, the first focusable element,
// showed a focus ring after a plain tap that opened the sheet.
describe('BottomSheet focus on entry', () => {
  function Sheet() {
    return (
      <PortalHost>
        <BottomSheet visible onDismiss={() => {}}>
          <Button>Apply</Button>
        </BottomSheet>
      </PortalHost>
    )
  }

  it('moves to the sheet, not to its drag handle', () => {
    renderWeb(<Sheet />)

    const sheet = screen.getByRole('dialog')
    expect(document.activeElement).toBe(sheet)
    expect(sheet.getAttribute('tabindex')).toBe('-1')
  })

  it('draws no browser outline on the sheet', () => {
    renderWeb(<Sheet />)

    expect(getComputedStyle(screen.getByRole('dialog')).outlineStyle).toBe(
      'none',
    )
  })

  it('reaches the drag handle with Tab, then the content', () => {
    renderWeb(<Sheet />)

    press('Tab')
    expect(document.activeElement).toBe(screen.getByLabelText('Drag handle'))
    press('Tab')
    expect(document.activeElement?.textContent).toBe('Apply')
  })
})

describe('Menu popup semantics', () => {
  it('announces the trigger as opening a menu, and whether it is open', () => {
    function Host({ visible }: { visible: boolean }) {
      return (
        <PortalHost>
          <Menu anchor={<Button>Actions</Button>} visible={visible}>
            <Menu.Item label="Edit" />
          </Menu>
        </PortalHost>
      )
    }

    const { rerender } = renderWeb(<Host visible={false} />)
    const trigger = screen.getByText('Actions').closest('[tabindex]')
    expect(trigger?.getAttribute('aria-haspopup')).toBe('menu')
    expect(trigger?.getAttribute('aria-expanded')).toBe('false')

    rerender(<Host visible />)
    expect(
      screen
        .getByText('Actions')
        .closest('[tabindex]')
        ?.getAttribute('aria-expanded'),
    ).toBe('true')
  })

  it('moves between items with the arrow keys', () => {
    renderWeb(
      <PortalHost>
        <Menu anchor={<Button>Actions</Button>} visible onDismiss={() => {}}>
          <Menu.Item label="Edit" />
          <Menu.Item label="Duplicate" />
          <Menu.Item label="Delete" />
        </Menu>
      </PortalHost>,
    )

    expect(document.activeElement?.textContent).toBe('Edit')
    press('ArrowDown')
    expect(document.activeElement?.textContent).toBe('Duplicate')
    press('ArrowDown')
    expect(document.activeElement?.textContent).toBe('Delete')
    press('ArrowDown')
    expect(document.activeElement?.textContent).toBe('Edit')
    press('ArrowUp')
    expect(document.activeElement?.textContent).toBe('Delete')
  })

  it('moves through selected and checked items with the arrow keys', () => {
    renderWeb(
      <PortalHost>
        <Menu anchor={<Button>Sort</Button>} visible onDismiss={() => {}}>
          <Menu.Item label="Name" selected />
          <Menu.Item label="Size" selected={false} />
          <Menu.Item label="Show hidden" checked={false} />
        </Menu>
      </PortalHost>,
    )

    expect(document.activeElement?.textContent).toBe('Name')
    press('ArrowDown')
    expect(document.activeElement?.textContent).toBe('Size')
    press('ArrowDown')
    expect(document.activeElement?.textContent).toBe('Show hidden')
  })

  it('dismisses on Escape', () => {
    const onDismiss = jest.fn()
    renderWeb(
      <PortalHost>
        <Menu anchor={<Button>Actions</Button>} visible onDismiss={onDismiss}>
          <Menu.Item label="Edit" />
        </Menu>
      </PortalHost>,
    )

    press('Escape')
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})

describe('TextField supporting text and validity', () => {
  it('points aria-describedby at the supporting text', () => {
    renderWeb(<TextField label="Email" supportingText="We never share it." />)

    const input = screen.getByRole('textbox')
    const describedBy = input.getAttribute('aria-describedby')
    expect(describedBy).not.toBeNull()
    expect(document.getElementById(describedBy as string)?.textContent).toBe(
      'We never share it.',
    )
  })

  it('describes itself with the error message, and reports invalidity', () => {
    renderWeb(<TextField label="Email" errorText="Enter a valid address." />)

    const input = screen.getByRole('textbox')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(
      document.getElementById(input.getAttribute('aria-describedby') as string)
        ?.textContent,
    ).toBe('Enter a valid address.')
  })

  it('sets neither attribute when there is nothing to describe', () => {
    renderWeb(<TextField label="Email" />)

    const input = screen.getByRole('textbox')
    expect(input.getAttribute('aria-describedby')).toBeNull()
    expect(input.getAttribute('aria-invalid')).toBeNull()
  })

  it('gives each field its own supporting-text id', () => {
    renderWeb(
      <>
        <TextField label="Email" supportingText="First" />
        <TextField label="Name" supportingText="Second" />
      </>,
    )

    const [first, second] = screen.getAllByRole('textbox')
    expect(first.getAttribute('aria-describedby')).not.toBe(
      second.getAttribute('aria-describedby'),
    )
  })
})

describe('TextField tab order', () => {
  /**
   * The container `Pressable` widens the press target and catches hover. It is
   * not a control, and it must not be a tab stop: focusing it does nothing a
   * keyboard user wants, and the input is one Tab further on either way.
   *
   * `accessible={false}` and `focusable={false}` do **not** stop it.
   * react-native-web 0.21 renders `tabindex="0"` on an enabled `Pressable`
   * and keeps it with both of those props set — measured, not assumed, which
   * is why this test reads the attribute rather than the props.
   */
  it('gives the input the only tab stop', () => {
    renderWeb(<TextField label="Email" />)

    const stops = [...document.querySelectorAll('[tabindex]')].filter(
      (el) => el.getAttribute('tabindex') !== '-1',
    )
    expect(stops).toHaveLength(0)

    // The input carries no `tabindex` of its own — it is focusable because it
    // is an `<input>`, which is exactly the one stop a field should have.
    const input = screen.getByRole('textbox')
    expect(input.getAttribute('tabindex')).toBeNull()
    input.focus()
    expect(document.activeElement).toBe(input)
  })

  it('does not add a stop per field', () => {
    renderWeb(
      <>
        <TextField label="Email" />
        <TextField label="Name" />
      </>,
    )

    const stops = [...document.querySelectorAll('[tabindex]')].filter(
      (el) => el.getAttribute('tabindex') !== '-1',
    )
    expect(stops).toHaveLength(0)
    expect(screen.getAllByRole('textbox')).toHaveLength(2)
  })
})

describe('Slider range mode on the keyboard', () => {
  /**
   * Each thumb of a range slider is its own `role="slider"` tab stop, so Tab
   * moves from one thumb to the other, and a key moves the thumb that has the
   * focus. The track wrapper is a `Pressable`, which react-native-web makes a
   * tab stop unless it passes `tabIndex={-1}`. A key on a thumb bubbles up to
   * the wrapper, which must not handle it a second time.
   */
  const renderRange = () => {
    const onValueChange = jest.fn()
    renderWeb(
      <Slider
        minimumValue={0}
        maximumValue={100}
        step={10}
        defaultValue={[20, 80]}
        onValueChange={onValueChange}
      />,
    )
    const [start, end] = screen.getAllByRole('slider')
    return { start: start!, end: end!, onValueChange }
  }

  it('gives each thumb a tab stop, and the wrapper none', () => {
    const { start, end } = renderRange()
    const stops = [...document.querySelectorAll('[tabindex]')].filter(
      (el) => el.getAttribute('tabindex') !== '-1',
    )
    expect(stops).toStrictEqual([start, end])
  })

  it('an arrow key moves the thumb that has the focus, once', () => {
    const { start, end, onValueChange } = renderRange()
    fireEvent.keyDown(end, { key: 'ArrowRight' })
    expect(onValueChange).toHaveBeenCalledTimes(1)
    expect(onValueChange).toHaveBeenLastCalledWith([20, 90])

    fireEvent.keyDown(start, { key: 'ArrowLeft' })
    expect(onValueChange).toHaveBeenCalledTimes(2)
    expect(onValueChange).toHaveBeenLastCalledWith([10, 90])
  })

  it('Home and End stop a thumb at the other thumb', () => {
    const { start, end, onValueChange } = renderRange()
    fireEvent.keyDown(start, { key: 'End' })
    expect(onValueChange).toHaveBeenLastCalledWith([80, 80])

    fireEvent.keyDown(end, { key: 'Home' })
    expect(onValueChange).toHaveBeenLastCalledWith([80, 80])
    fireEvent.keyDown(end, { key: 'End' })
    expect(onValueChange).toHaveBeenLastCalledWith([80, 100])
  })

  it('a key on the wrapper, which a click on the track focuses, moves the start thumb', () => {
    const { start, onValueChange } = renderRange()
    const wrapper = start.parentElement!.closest('[tabindex="-1"]')!
    fireEvent.keyDown(wrapper, { key: 'ArrowRight' })
    expect(onValueChange).toHaveBeenLastCalledWith([30, 80])
  })
})

describe('SearchBar tab order', () => {
  /**
   * The same wrapper `Pressable` as TextField, for the same reason: it widens
   * the press target and catches hover, and must not cost a keyboard stop.
   */
  it('gives the input the only stop while the bar is empty', () => {
    renderWeb(<SearchBar placeholder="Search" />)

    const stops = [...document.querySelectorAll('[tabindex]')].filter(
      (el) => el.getAttribute('tabindex') !== '-1',
    )
    expect(stops).toHaveLength(0)
    const input = screen.getByRole('searchbox')
    input.focus()
    expect(document.activeElement).toBe(input)
  })

  it('adds the clear button as the one extra stop once there is text', () => {
    renderWeb(<SearchBar placeholder="Search" value="rain" />)

    const stops = [...document.querySelectorAll('[tabindex]')].filter(
      (el) => el.getAttribute('tabindex') !== '-1',
    )
    expect(stops).toHaveLength(1)
    expect(stops[0].getAttribute('aria-label')).toBe('Clear search')
  })
})

describe('Tooltip description', () => {
  it('links the anchor to the tooltip only while it is shown', () => {
    function Host({ visible }: { visible: boolean }) {
      return (
        <PortalHost>
          <Tooltip anchor={<Button>Save</Button>} visible={visible}>
            Saves your changes
          </Tooltip>
        </PortalHost>
      )
    }

    const { rerender } = renderWeb(<Host visible={false} />)
    const anchor = () => screen.getByText('Save').closest('[tabindex]')
    expect(anchor()?.getAttribute('aria-describedby')).toBeNull()

    rerender(<Host visible />)
    const describedBy = anchor()?.getAttribute('aria-describedby')
    expect(describedBy).not.toBeNull()
    expect(document.getElementById(describedBy as string)?.textContent).toBe(
      'Saves your changes',
    )
  })

  // An MD3 icon button uses its label as the tooltip text. A description that
  // repeats the name makes a screen reader say the name two times.
  it.each([
    {
      name: 'accessibilityLabel',
      anchor: <IconButton icon="heart" accessibilityLabel="Like" />,
    },
    { name: 'aria-label', anchor: <Button aria-label="Like">Heart</Button> },
  ])(
    'does not describe an anchor whose $name is the tooltip text',
    ({ anchor }) => {
      renderWeb(
        <PortalHost>
          <Tooltip anchor={anchor} visible>
            Like
          </Tooltip>
        </PortalHost>,
      )

      expect(screen.getByRole('tooltip')).toBeTruthy()
      expect(
        screen.getByRole('button').getAttribute('aria-describedby'),
      ).toBeNull()
    },
  )

  it('describes a labelled anchor when the tooltip text adds to the label', () => {
    renderWeb(
      <PortalHost>
        <Tooltip
          anchor={<IconButton icon="heart" accessibilityLabel="Like" />}
          visible
        >
          Add to your favourites
        </Tooltip>
      </PortalHost>,
    )

    const describedBy = screen
      .getByRole('button')
      .getAttribute('aria-describedby')
    expect(document.getElementById(describedBy as string)?.textContent).toBe(
      'Add to your favourites',
    )
  })
})

describe('SearchView focus trap', () => {
  it('moves focus to the input, not to the back button before it', () => {
    renderWeb(
      <PortalHost>
        <SearchView visible onDismiss={() => {}} placeholder="Search" />
      </PortalHost>,
    )

    expect(document.activeElement).toBe(screen.getByRole('searchbox'))
  })

  it('cycles Tab within the view and closes on Escape', () => {
    const onDismiss = jest.fn()
    renderWeb(
      <PortalHost>
        <Button>Behind</Button>
        <SearchView
          visible
          onDismiss={onDismiss}
          placeholder="Search"
          value="rain"
        />
      </PortalHost>,
    )

    // Back button, input, clear button. Shift-Tab from the input lands on
    // the back button, and Tab from the clear button wraps to it.
    press('Tab', { shiftKey: true })
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Back')
    press('Tab')
    expect(document.activeElement).toBe(screen.getByRole('searchbox'))
    press('Tab')
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Clear search',
    )
    press('Tab')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Back')

    press('Escape')
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('returns focus to the trigger on close', () => {
    function Screen() {
      const [open, setOpen] = useState(false)
      return (
        <PortalHost>
          <Button onPress={() => setOpen(true)}>Open</Button>
          <SearchView
            visible={open}
            onDismiss={() => setOpen(false)}
            placeholder="Search"
          />
        </PortalHost>
      )
    }
    renderWeb(<Screen />)
    const trigger = screen.getByRole('button', { name: 'Open' })
    act(() => {
      trigger.focus()
      fireEvent.click(trigger)
    })
    expect(document.activeElement).toBe(screen.getByRole('searchbox'))

    act(() => {
      press('Escape')
    })
    expect(document.activeElement).toBe(trigger)
  })
})

describe('SearchBar as a trigger', () => {
  it('is one tab stop, a button, and the input is hidden and read-only', () => {
    const onPress = jest.fn()
    renderWeb(<SearchBar placeholder="Search" value="rain" onPress={onPress} />)

    const stops = document.querySelectorAll('[tabindex="0"]')
    // The bar button and the clear button.
    expect(stops).toHaveLength(2)
    const button = screen.getByRole('button', { name: 'Search' })
    expect(button.getAttribute('tabindex')).toBe('0')

    const input = document.querySelector('input')
    expect(input?.getAttribute('tabindex')).toBe('-1')
    expect(input?.getAttribute('aria-hidden')).toBe('true')
    expect(input?.readOnly).toBe(true)

    fireEvent.click(button)
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('does not reopen a view that returns focus to it on close', () => {
    function Screen() {
      const [open, setOpen] = useState(false)
      return (
        <PortalHost>
          <SearchBar placeholder="Search" onPress={() => setOpen(true)} />
          <SearchView
            visible={open}
            onDismiss={() => setOpen(false)}
            placeholder="Search"
          />
        </PortalHost>
      )
    }
    renderWeb(<Screen />)
    const trigger = screen.getByRole('button', { name: 'Search' })
    act(() => {
      trigger.focus()
      fireEvent.click(trigger)
    })
    expect(document.activeElement).toBe(screen.getByRole('searchbox'))

    act(() => {
      press('Escape')
    })
    // With a bar that opened on focus, the returned focus reopened the view
    // and moved focus back into it. The trigger holds it now.
    expect(document.activeElement).toBe(trigger)
  })
})

describe('a selection control with no onValueChange in a pressable row', () => {
  it.each([
    ['Checkbox', Checkbox],
    ['Radio', Radio],
    ['Switch', Switch],
  ] as const)(
    '%s leaves the tab stop and the click to the row',
    (_, Control) => {
      const onPress = jest.fn()
      const { container } = renderWeb(
        <ListItem
          headlineText="Wi-Fi"
          onPress={onPress}
          trailingContent={<Control value testID="control" />}
        />,
      )
      const control = container.querySelector('[data-testid="control"]')!

      expect(control.getAttribute('aria-hidden')).toBe('true')
      expect(control.getAttribute('tabindex')).toBe('-1')
      expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(1)

      // An enabled control stopped the click, so the row press never fired.
      fireEvent.click(control)
      expect(onPress).toHaveBeenCalledTimes(1)
    },
  )
})

describe('BottomAppBar hide on scroll', () => {
  // A plain `{ value }` stub is a scroll offset under the shared Reanimated
  // mock, as in the native BottomAppBar tests.
  function renderHidingBar() {
    const offset = { value: 0 } as SharedValue<number>
    const result = renderWebSettled(
      <BottomAppBar
        actions={[{ icon: 'magnify', accessibilityLabel: 'Search' }]}
        scrollOffset={offset}
        testID="bar"
      />,
    )
    const scrollTo = (value: number) => {
      offset.value = value
      result.flush()
    }
    return { ...result, scrollTo }
  }

  // react-native-web resolves `isScreenReaderEnabled` to `true` on every
  // page. A screen-reader check that ran on web would keep the bar in place.
  it('hides on web after the screen-reader check settles', async () => {
    const { scrollTo } = renderHidingBar()
    await act(async () => {})
    scrollTo(200)
    expect(screen.getByTestId('bar').style.transform).toBe('translateY(80px)')
  })

  it('comes back when Tab moves focus to a control in the bar', () => {
    const { flush, scrollTo } = renderHidingBar()
    scrollTo(200)
    act(() => screen.getByRole('button', { name: 'Search' }).focus())
    flush()
    expect(screen.getByTestId('bar').style.transform).toBe('translateY(0px)')
  })
})

describe('Toolbar slots and the tab order', () => {
  const ui = (expanded: boolean) => (
    <Toolbar
      expanded={expanded}
      leading={
        <IconButton variant="standard" icon="undo" accessibilityLabel="Undo" />
      }
      testID="toolbar"
    >
      <IconButton variant="standard" icon="pencil" accessibilityLabel="Edit" />
    </Toolbar>
  )

  // A closed slot is `display: none`, so Tab and a screen reader skip it.
  it('takes a closed slot out of the tab order', () => {
    renderWebSettled(ui(false))
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeTruthy()
  })

  it('puts an open slot back in the tab order', () => {
    const { rerender } = renderWebSettled(ui(false))
    rerender(ui(true))
    const undo = screen.getByRole('button', { name: 'Undo' })
    act(() => undo.focus())
    expect(document.activeElement).toBe(undo)
  })
})

describe('Toolbar with a FAB and the tab order', () => {
  const ui = (expanded: boolean) => (
    <Toolbar
      expanded={expanded}
      fab={{ icon: 'plus', accessibilityLabel: 'Add' }}
      testID="toolbar"
    >
      <IconButton variant="standard" icon="pencil" accessibilityLabel="Edit" />
    </Toolbar>
  )

  // jsdom runs no layout. The toolbar content lays out once before it hides,
  // so a browser reports its size: this feeds that report in by hand.
  function layOutPill() {
    const node = screen.getByTestId('toolbar-pill-content') as Element & {
      __reactLayoutHandler?: (event: unknown) => void
    }
    act(() => {
      node.__reactLayoutHandler?.({
        nativeEvent: { layout: { x: 0, y: 0, width: 64, height: 64 } },
      })
    })
  }

  // Collapsed, only the FAB stays: the closed toolbar is `display: none`.
  it('keeps only the FAB in the tab order while collapsed', () => {
    renderWebSettled(ui(false))
    layOutPill()
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
    const add = screen.getByRole('button', { name: 'Add' })
    act(() => add.focus())
    expect(document.activeElement).toBe(add)
  })

  it('puts the toolbar back in the tab order when it expands', () => {
    const { rerender } = renderWebSettled(ui(false))
    rerender(ui(true))
    expect(screen.getByRole('button', { name: 'Edit' })).toBeTruthy()
  })
})

describe('Toolbar hide on scroll', () => {
  function renderHidingToolbar(props: { orientation?: 'vertical' } = {}) {
    const offset = { value: 0 } as SharedValue<number>
    const result = renderWebSettled(
      <Toolbar {...props} scrollOffset={offset} testID="toolbar">
        <IconButton
          variant="standard"
          icon="pencil-outline"
          accessibilityLabel="Draw"
        />
      </Toolbar>,
    )
    const scrollTo = (value: number) => {
      offset.value = value
      result.flush()
    }
    return { ...result, scrollTo }
  }

  afterEach(() => {
    document.documentElement.removeAttribute('dir')
  })

  it('moves a floating toolbar down by its size and the 16dp offset', async () => {
    const { scrollTo } = renderHidingToolbar()
    await act(async () => {})
    scrollTo(200)
    expect(screen.getByTestId('toolbar').style.transform).toBe(
      'translateY(80px)',
    )
  })

  // The web reads the direction from the document. A transform doesn't
  // mirror, so the end edge of a vertical toolbar is the left side here.
  it('moves a vertical toolbar left under dir="rtl"', () => {
    document.documentElement.setAttribute('dir', 'rtl')
    const { scrollTo } = renderHidingToolbar({ orientation: 'vertical' })
    scrollTo(200)
    expect(screen.getByTestId('toolbar').style.transform).toBe(
      'translateX(-88px)',
    )
  })

  it('comes back when Tab moves focus to a control in the toolbar', () => {
    const { flush, scrollTo } = renderHidingToolbar()
    scrollTo(200)
    act(() => screen.getByRole('button', { name: 'Draw' }).focus())
    flush()
    expect(screen.getByTestId('toolbar').style.transform).toBe(
      'translateY(0px)',
    )
  })
})

describe('a toggle action keeps the focus when its icon or label changes', () => {
  type Toggle = (on: boolean) => ReactElement
  const icon = (on: boolean) => (on ? 'select-off' : 'select-all')
  const label = (on: boolean) => (on ? 'Select none' : 'Select all')
  const saveLabel = (on: boolean) => (on ? 'Saving' : 'Save')
  const iconAction = (on: boolean) => [
    { icon: icon(on), accessibilityLabel: label(on) },
  ]

  const cases: [string, Toggle, (on: boolean) => string][] = [
    [
      'AppBar icon action',
      (on) => <AppBar title="Watchlist" actions={iconAction(on)} />,
      label,
    ],
    [
      'AppBar icon action with a tooltip',
      (on) => (
        <PortalHost>
          <AppBar title="Watchlist" actions={iconAction(on)} />
        </PortalHost>
      ),
      label,
    ],
    [
      'AppBar text action',
      (on) => (
        <AppBar
          title="Edit"
          actions={[
            { label: saveLabel(on), accessibilityLabel: saveLabel(on) },
          ]}
        />
      ),
      saveLabel,
    ],
    [
      'BottomAppBar action',
      (on) => <BottomAppBar actions={iconAction(on)} />,
      label,
    ],
    [
      'SearchBar action',
      (on) => <SearchBar placeholder="Search" actions={iconAction(on)} />,
      label,
    ],
    [
      'SearchView action',
      (on) => (
        <PortalHost>
          <SearchView
            visible
            onDismiss={() => {}}
            placeholder="Search"
            actions={iconAction(on)}
          />
        </PortalHost>
      ),
      label,
    ],
  ]

  it.each(cases)('%s', (_name, render, name) => {
    const { rerender } = renderWeb(render(false))
    const button = screen.getByRole('button', { name: name(false) })
    act(() => button.focus())

    rerender(render(true))

    expect(screen.getByRole('button', { name: name(true) })).toBe(button)
    expect(document.activeElement).toBe(button)
  })
})
