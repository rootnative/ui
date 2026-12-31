/**
 * DOM-level regression net for **pointer and keyboard interaction on web**.
 *
 * Why this file exists: web is the only platform with a real pointer. Hover
 * does not exist on a touch device, and `:focus-visible` — showing a focus ring
 * to keyboard users but not to mouse users — is a browser concept with no
 * native equivalent. So the entire hover half of `useStateLayer` and all of
 * `focus-visible.ts`'s modality tracking are, by construction, unreachable from
 * the `react-native` project. `focus-visible.ts` in particular installs its
 * `keydown`/`pointerdown` listeners only when `document` exists, so on native it
 * is a constant `'pointer'` and every branch below it is dead code.
 *
 * What this covers that `focus.web.test.tsx` does not: that file is about focus
 * *order* and the `aria-*` attributes relating two elements. This one is about
 * the visual feedback — which layer paints, and for which input modality.
 *
 * **These tests must settle.** The web project shares the native suite's
 * Reanimated mock, so it inherits the staleness documented in CLAUDE.md: the
 * render that commits an interaction runs the `useAnimatedStyle` worklet before
 * its own effect writes the new shared value. An assertion taken directly after
 * `hover` reads the *rest* background and passes for entirely the
 * wrong reason — a false green that looks identical to a real one. Hence
 * `renderWebSettled` and the explicit `flush()` after every event.
 */
import { lightTheme } from '@rootnative/core/material'
import { alphaColor, isFocusVisible } from '@rootnative/utils'
import { act, createEvent, fireEvent, screen } from '@testing-library/react'
import { useState } from 'react'
import { AppBar } from '../../appbar'
import { Button } from '../../button'
import { Card } from '../../card'
import { Checkbox } from '../../checkbox'
import { Chip } from '../../chip'
import { FAB } from '../../fab'
import { IconButton } from '../../icon-button'
import { ListItem } from '../../list'
import { Menu } from '../../menu'
import { PortalHost } from '../../portal/PortalHost'
import { Radio } from '../../radio'
import { SearchBar } from '../../search-bar'
import { Slider } from '../../slider'
import { Switch } from '../../switch'
import { Tooltip } from '../../tooltip'
import { PLAIN_TOOLTIP_DURATION } from '../../tooltip/styles'
import { hover, renderWeb, renderWebSettled, unhover } from './render-web'

/**
 * The modality store in `focus-visible.ts` is module-level and shared across
 * every test in the file, so a test that leaves it on `'keyboard'` would make
 * the next one's "mouse focus paints nothing" assertion pass vacuously. Reset
 * to pointer — the default — before each test.
 */
beforeEach(() => {
  fireEvent.pointerDown(document)
})

/** The inline background of the node carrying the animated state layer. */
function background(role: string) {
  return screen.getByRole(role).style.backgroundColor
}

describe('hover paints a state layer', () => {
  it.each([
    { name: 'Button', role: 'button', ui: <Button>Save</Button> },
    {
      name: 'IconButton',
      role: 'button',
      ui: <IconButton icon="heart" accessibilityLabel="Like" />,
    },
    {
      name: 'Chip',
      role: 'button',
      ui: <Chip onPress={() => {}}>Assist</Chip>,
    },
    {
      name: 'FAB',
      role: 'button',
      ui: <FAB icon="plus" accessibilityLabel="Add" />,
    },
    {
      name: 'ListItem',
      role: 'button',
      ui: <ListItem headlineText="Item" onPress={() => {}} />,
    },
  ])('$name', ({ role, ui }) => {
    const { flush } = renderWebSettled(ui)
    const rest = background(role)

    hover(screen.getByRole(role))
    flush()

    expect(background(role)).not.toBe(rest)
  })

  it('moves the corners of a segmented ListItem', () => {
    const { flush } = renderWebSettled(
      <ListItem
        headlineText="Item"
        variant="segmented"
        position="first"
        onPress={() => {}}
      />,
    )
    const row = screen.getByRole('button')
    const corners = () => [
      row.style.borderTopLeftRadius,
      row.style.borderBottomRightRadius,
    ]
    expect(corners()).toEqual(['16px', '4px'])

    hover(row)
    flush()
    expect(corners()).toEqual(['12px', '12px'])

    unhover(row)
    flush()
    expect(corners()).toEqual(['16px', '4px'])
  })

  it('returns to the rest color when the pointer leaves', () => {
    const { flush } = renderWebSettled(<Button>Save</Button>)
    const rest = background('button')

    hover(screen.getByRole('button'))
    flush()
    expect(background('button')).not.toBe(rest)

    unhover(screen.getByRole('button'))
    flush()
    expect(background('button')).toBe(rest)
  })

  it('paints nothing while disabled', () => {
    const { flush } = renderWebSettled(<Button disabled>Save</Button>)
    const rest = background('button')

    hover(screen.getByRole('button'))
    flush()

    expect(background('button')).toBe(rest)
  })

  /**
   * The override contract in CLAUDE.md: a `containerColor` override must
   * re-derive its own hover layer rather than leaving the variant default. On
   * web that is checkable end to end, because the derived color is a real
   * inline background.
   */
  it('derives the hover layer from a containerColor override', () => {
    const { flush } = renderWebSettled(
      <Button containerColor="rgb(0, 128, 0)">Save</Button>,
    )
    expect(background('button')).toBe('rgb(0, 128, 0)')

    hover(screen.getByRole('button'))
    flush()

    const hovered = background('button')
    expect(hovered).not.toBe('rgb(0, 128, 0)')
    // Derived from the override, so it must not be the default variant's
    // hover layer either.
    expect(hovered).not.toBe('rgb(115, 94, 171)')
  })

  /**
   * In an `AppBar` slot a standard `IconButton` takes the bar's content color,
   * and MD3 derives the state layer from the content color. On a `primary` bar
   * the layer is then light, not the dark `onSurfaceVariant` one.
   *
   * `flush` clones the root only, and `AppBar` memoizes its slot on the
   * `trailing` element. So the bar renders from a component that makes a new
   * element on each pass, or the flush never reaches the button.
   */
  it('derives the hover layer of a standard IconButton from the AppBar', () => {
    function PrimaryBar() {
      return (
        <AppBar
          title="Inbox"
          colorScheme="primary"
          trailing={
            <IconButton
              icon="share"
              variant="standard"
              accessibilityLabel="Share"
            />
          }
        />
      )
    }
    const { flush } = renderWebSettled(<PrimaryBar />)
    const share = screen.getByRole('button', { name: 'Share' })

    hover(share)
    flush()

    expect(share.style.backgroundColor).toBe(
      cssColor(
        alphaColor(
          lightTheme.colors.onPrimary,
          lightTheme.stateLayer.hoveredOpacity,
        ),
      ),
    )
  })
})

/** The color as the DOM serializes it, so a hex and an `rgba()` compare. */
function cssColor(color: string) {
  const probe = document.createElement('div')
  probe.style.backgroundColor = color
  return probe.style.backgroundColor
}

/**
 * The selection controls are deliberately not in the table above. Their state
 * layer is a circular **halo** whose opacity animates — per MD3, where a
 * checkbox/radio/switch shows a round overlay rather than tinting its own box —
 * so nothing about their container background changes on hover. Asserting on
 * `backgroundColor` here would look like a hover regression while the control
 * is behaving exactly as specified.
 */
describe('selection controls hover through a halo, not a background', () => {
  /** Inline opacities in the subtree, which is where the halo lives. */
  function opacities(container: HTMLElement) {
    return Array.from(container.querySelectorAll<HTMLElement>('*'))
      .map((node) => node.style.opacity)
      .filter((value) => value !== '')
  }

  it.each([
    { name: 'Checkbox', role: 'checkbox', ui: <Checkbox /> },
    { name: 'Radio', role: 'radio', ui: <Radio /> },
    { name: 'Switch', role: 'switch', ui: <Switch /> },
  ])('$name', ({ role, ui }) => {
    const { container, flush } = renderWebSettled(ui)
    expect(opacities(container).every((value) => value === '0')).toBe(true)

    hover(screen.getByRole(role))
    flush()

    // The theme's hovered opacity, reached from 0.
    expect(opacities(container)).toContain('0.08')
  })
})

/**
 * The `:focus-visible` contract. A mouse user clicking a button must not get a
 * focus ring; a keyboard user tabbing to it must. `focus-visible.ts` decides
 * this from the *last input event seen on the document*, which is why each test
 * dispatches one before focusing.
 */
describe('focus feedback is keyboard-only', () => {
  it('paints no focus layer when focus arrives from a pointer', () => {
    const { flush } = renderWebSettled(<Button>Save</Button>)
    const rest = background('button')

    fireEvent.pointerDown(document)
    fireEvent.focus(screen.getByRole('button'))
    flush()

    expect(background('button')).toBe(rest)
  })

  it('paints a focus layer when focus arrives from the keyboard', () => {
    const { flush } = renderWebSettled(<Button>Save</Button>)
    const rest = background('button')

    fireEvent.keyDown(document, { key: 'Tab' })
    fireEvent.focus(screen.getByRole('button'))
    flush()

    expect(background('button')).not.toBe(rest)
  })

  /**
   * A modifier chord (⌘R, Ctrl+C) is not navigation — it is routinely pressed
   * with the other hand while using a mouse, so it must not flip the modality
   * and light up a focus ring on the next click.
   */
  /**
   * `@rootnative/utils`' own modality store ignores modifier chords (⌘R,
   * Ctrl+C) on purpose: they are routinely pressed with the other hand during
   * mouse work, so treating one as navigation would light a focus ring on the
   * next click. This asserts that policy.
   *
   * **It is not the store the state layers actually consult.** `useStateLayer`
   * → inertia's `useGestureLayer` calls inertia's *own* `isFocusVisible`
   * (`packages/core/src/gestures/focusVisibility.ts`), a second, independent
   * tracker. It skips a chord too, and the chord test below pins that rule
   * for the state layers.
   */
  it('the utils modality store ignores a modifier chord', () => {
    fireEvent.pointerDown(document)
    fireEvent.keyDown(document, { key: 'r', metaKey: true })
    expect(isFocusVisible()).toBe(false)

    // Positive control, so the assertion above cannot pass by the store being
    // inert: a bare navigation key does flip it.
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(isFocusVisible()).toBe(true)
  })

  /**
   * `Slider` reads the utils store, and the components remove the browser's
   * focus outline. A store that started in pointer modality would leave a
   * slider that a script focuses before any user input with no indicator, so
   * it starts in keyboard modality, as inertia's tracker does. A fresh module
   * is the only way to see the start value: every other test here moves it.
   */
  it('the utils modality store starts in keyboard modality on web', () => {
    jest.isolateModules(() => {
      const {
        isFocusVisible: freshIsFocusVisible,
        // eslint-disable-next-line @typescript-eslint/no-require-imports
      } = require('@rootnative/utils')
      expect(freshIsFocusVisible()).toBe(true)
    })
  })

  /**
   * A modifier chord (⌘S, Ctrl+C) is not keyboard navigation, so it must not
   * flip inertia's modality tracker to `'keyboard'`. If it did, a mouse user
   * who presses ⌘S in a form would see a focus layer on the next focus.
   *
   * This test pins the fallback rule only. `fireEvent.focus` dispatches a
   * focus event that moves no focus, so inertia asks its tracker, not the
   * browser. For the same sequence with a real script focus (a click on
   * nothing, a chord, `.focus()`), Chromium matches `:focus-visible` and
   * shows a ring, and inertia follows the browser.
   */
  it('a modifier chord does not paint a focus layer', () => {
    fireEvent.pointerDown(document)
    const { flush } = renderWebSettled(<Button>Save</Button>)
    const rest = background('button')

    fireEvent.keyDown(document, { key: 'r', metaKey: true })
    fireEvent.focus(screen.getByRole('button'))
    flush()

    expect(background('button')).toBe(rest)
  })

  it('goes back to pointer modality after a click', () => {
    const { flush } = renderWebSettled(<Button>Save</Button>)
    const rest = background('button')

    fireEvent.keyDown(document, { key: 'Tab' })
    fireEvent.focus(screen.getByRole('button'))
    flush()
    expect(background('button')).not.toBe(rest)

    fireEvent.blur(screen.getByRole('button'))
    fireEvent.pointerDown(document)
    fireEvent.focus(screen.getByRole('button'))
    flush()
    expect(background('button')).toBe(rest)
  })
})

/**
 * The focus *ring* is a separate absolutely-positioned node whose opacity is
 * driven by `states.focusVisible`, rather than part of the state-layer
 * background. It is the visible affordance, so it gets its own assertions.
 */
describe('the focus ring follows the same modality rule', () => {
  /** Inline opacities in the subtree — the ring is the only node that sets one. */
  function opacities(container: HTMLElement) {
    return Array.from(container.querySelectorAll<HTMLElement>('*'))
      .map((node) => node.style.opacity)
      .filter((value) => value !== '')
  }

  it('is transparent at rest', () => {
    const { container } = renderWebSettled(<Button>Save</Button>)
    expect(opacities(container)).toContain('0')
  })

  it('stays transparent for a pointer focus', () => {
    const { container, flush } = renderWebSettled(<Button>Save</Button>)

    fireEvent.pointerDown(document)
    fireEvent.focus(screen.getByRole('button'))
    flush()

    expect(opacities(container)).toContain('0')
    expect(opacities(container)).not.toContain('1')
  })

  it('becomes opaque for a keyboard focus', () => {
    const { container, flush } = renderWebSettled(<Button>Save</Button>)

    fireEvent.keyDown(document, { key: 'Tab' })
    fireEvent.focus(screen.getByRole('button'))
    flush()

    expect(opacities(container)).toContain('1')
  })

  it.each([
    { name: 'Card', ui: <Card onPress={() => {}}>{null}</Card> },
    { name: 'Chip', ui: <Chip onPress={() => {}}>Assist</Chip> },
    {
      name: 'FAB',
      ui: <FAB icon="plus" accessibilityLabel="Add" />,
    },
  ])('$name paints a ring on keyboard focus', ({ ui }) => {
    const { container, flush } = renderWebSettled(ui)

    fireEvent.keyDown(document, { key: 'Tab' })
    fireEvent.focus(screen.getByRole('button'))
    flush()

    expect(opacities(container)).toContain('1')
  })
})

/**
 * The components remove the browser's focus outline, so a ring must show
 * wherever the browser would draw that outline. After a click that focuses
 * nothing, Chromium marks the next focus that a script moves as
 * `:focus-visible`, while the modality store is in pointer modality. So a
 * focus handler asks the focused element first.
 *
 * jsdom matches `:focus-visible` on every focused element, so these tests
 * prove that the component asks the browser, not what Chromium answers. A
 * `fireEvent.focus` moves no focus, so it still reads the modality store.
 */
describe('focus feedback follows the browser :focus-visible', () => {
  function focusEvent(focused: boolean, visible: boolean | 'throws') {
    return {
      target: {
        matches(selector: string) {
          if (selector === ':focus') return focused
          if (visible === 'throws') throw new SyntaxError(selector)
          return visible
        },
      },
    }
  }

  /** The low thumb's focus ring is the first node in the track with an opacity. */
  function sliderRingOpacity() {
    const slider = screen.getByRole('slider')
    return Array.from(slider.querySelectorAll<HTMLElement>('*'))
      .map((node) => node.style.opacity)
      .find((value) => value !== '')
  }

  it('the utils store lets the browser decide for a focused target', () => {
    expect(isFocusVisible(focusEvent(true, true))).toBe(true)

    fireEvent.keyDown(document, { key: 'Tab' })
    expect(isFocusVisible(focusEvent(true, false))).toBe(false)
  })

  it('the utils store falls back to the modality without a browser answer', () => {
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(isFocusVisible(focusEvent(false, false))).toBe(true)
    expect(isFocusVisible(focusEvent(true, 'throws'))).toBe(true)

    fireEvent.pointerDown(document)
    expect(isFocusVisible(focusEvent(false, true))).toBe(false)
    expect(isFocusVisible(focusEvent(true, 'throws'))).toBe(false)
  })

  it('a Slider that a script focuses after a click on nothing shows its ring', () => {
    const { flush } = renderWebSettled(
      <Slider accessibilityLabel="Volume" defaultValue={0.5} />,
    )

    act(() => screen.getByRole('slider').focus())
    flush()

    expect(sliderRingOpacity()).toBe('1')
  })

  it('a focus on the end thumb of a range Slider shows the ring of that thumb only', () => {
    const { flush } = renderWebSettled(
      <Slider accessibilityLabel="Price" defaultValue={[0.2, 0.8]} />,
    )
    const [start, end] = screen.getAllByRole('slider')

    act(() => end!.focus())
    flush()

    // The two focus rings are the first nodes in the track with an opacity:
    // the start ring, then the end ring.
    const rings = Array.from(
      start!.parentElement!.querySelectorAll<HTMLElement>('*'),
    )
      .map((node) => node.style.opacity)
      .filter((value) => value !== '')
      .slice(0, 2)
    expect(rings).toEqual(['0', '1'])
  })

  it('a dispatched focus on a Slider after a pointer press shows no ring', () => {
    const { flush } = renderWebSettled(
      <Slider accessibilityLabel="Volume" defaultValue={0.5} />,
    )

    fireEvent.focus(screen.getByRole('slider'))
    flush()

    expect(sliderRingOpacity()).toBe('0')
  })

  /**
   * The low thumb: the one node whose inline radius is half its inline width.
   * Static styles such as its height compile to classes, so only the animated
   * width and radius are inline.
   */
  function sliderHandleWidth() {
    const slider = screen.getByRole('slider')
    return Array.from(slider.querySelectorAll<HTMLElement>('*')).find(
      ({ style }) =>
        style.width !== '' &&
        parseFloat(style.borderTopLeftRadius) * 2 === parseFloat(style.width),
    )?.style.width
  }

  it('a visible focus narrows the Slider handle to 2 dp, as a press does', () => {
    const { flush } = renderWebSettled(
      <Slider accessibilityLabel="Volume" defaultValue={0.5} />,
    )
    expect(sliderHandleWidth()).toBe('4px')

    act(() => screen.getByRole('slider').focus())
    flush()

    expect(sliderHandleWidth()).toBe('2px')
  })

  it('a focus with no visible ring keeps the 4 dp Slider handle', () => {
    const { flush } = renderWebSettled(
      <Slider accessibilityLabel="Volume" defaultValue={0.5} />,
    )

    fireEvent.pointerDown(document)
    fireEvent.focus(screen.getByRole('slider'))
    flush()

    expect(sliderHandleWidth()).toBe('4px')
  })

  /**
   * After a click on nothing, Chromium shows the focus that a script moves
   * next, so the `Button` must show its focus layer. inertia's tracker is in
   * pointer modality here. The layer shows because inertia's `useGesture`
   * asks the focused element whether it matches `:focus-visible`. jsdom
   * matches `:focus-visible` on every focused element, so this test proves
   * that the layer follows the browser's answer. It does not prove that
   * jsdom answers as Chromium does.
   */
  it('a Button that a script focuses after a click on nothing shows its focus layer', () => {
    const { flush } = renderWebSettled(<Button>Save</Button>)
    const rest = background('button')
    // inertia attaches its listeners when the first tracking component
    // mounts, so the click comes after the render.
    fireEvent.pointerDown(document)

    act(() => screen.getByRole('button').focus())
    flush()

    expect(background('button')).not.toBe(rest)
  })
})

/**
 * The SearchBar splits its gesture handlers across two hosts: hover arrives on
 * the wrapper `Pressable`, and focus arrives on the `<input>`. Neither host is
 * the node that paints — that is the pill between them — so these tests read
 * the pill, not the element the event hits.
 */
describe('SearchBar state layer', () => {
  function parts() {
    const input = screen.getByRole('searchbox')
    const pill = input.parentElement as HTMLElement
    const wrapper = pill.parentElement as HTMLElement
    return { input, pill, wrapper }
  }

  it('paints a hover layer on the pill', () => {
    const { flush } = renderWebSettled(<SearchBar placeholder="Search" />)
    const rest = parts().pill.style.backgroundColor

    hover(parts().wrapper)
    flush()

    expect(parts().pill.style.backgroundColor).not.toBe(rest)
  })

  it('paints no hover layer while disabled', () => {
    const { flush } = renderWebSettled(
      <SearchBar placeholder="Search" disabled />,
    )
    const rest = parts().pill.style.backgroundColor

    hover(parts().wrapper)
    flush()

    expect(parts().pill.style.backgroundColor).toBe(rest)
  })

  it('paints nothing when a pointer focuses the input', () => {
    const { flush } = renderWebSettled(<SearchBar placeholder="Search" />)
    const rest = parts().pill.style.backgroundColor

    fireEvent.pointerDown(document)
    fireEvent.focus(parts().input)
    flush()

    expect(parts().pill.style.backgroundColor).toBe(rest)
  })

  it('paints a focus layer and a ring when the keyboard focuses the input', () => {
    const { container, flush } = renderWebSettled(
      <SearchBar placeholder="Search" />,
    )
    const rest = parts().pill.style.backgroundColor

    fireEvent.keyDown(document, { key: 'Tab' })
    fireEvent.focus(parts().input)
    flush()

    expect(parts().pill.style.backgroundColor).not.toBe(rest)
    const opacities = Array.from(
      container.querySelectorAll<HTMLElement>('*'),
    ).map((node) => node.style.opacity)
    expect(opacities).toContain('1')
  })
})

/**
 * Two react-native-web behaviors that no native test can see. RNW ends the
 * hover of a Pressable when the pointer enters a Pressable inside it, and
 * starts it again when the pointer leaves that one, also when the pointer
 * leaves both. RNW also starts the long-press timer for a mouse, and a click
 * after the timer skips `onPress`.
 */
describe('Tooltip on web', () => {
  const NO_HOVER = '(any-hover: none)'

  afterEach(() => {
    ;(window.matchMedia(NO_HOVER) as { matches: boolean }).matches = false
    jest.useRealTimers()
  })

  function renderTooltip(props: {
    onPress?: () => void
    onDismiss?: () => void
  }) {
    renderWeb(
      <PortalHost>
        <Tooltip
          anchor={<Button onPress={props.onPress}>Save</Button>}
          onDismiss={props.onDismiss}
        >
          Save changes
        </Tooltip>
      </PortalHost>,
    )
    return screen.getByRole('button')
  }

  function holdMouse(target: HTMLElement) {
    fireEvent.mouseDown(target, { button: 0 })
    act(() => {
      jest.advanceTimersByTime(600)
    })
  }

  function click(target: HTMLElement) {
    fireEvent.mouseDown(target, { button: 0 })
    fireEvent.mouseUp(target, { button: 0 })
    fireEvent.click(target, { button: 0 })
  }

  function wrapperOf(anchor: HTMLElement) {
    return anchor.closest('[tabindex="-1"]') as HTMLElement
  }

  // A browser sends all the events of one pointer move before React renders,
  // so each move is one `act`. react-native-web reads the enter and leave
  // events of `hover` and `unhover`, and React reads `pointerover` and
  // `pointerout`.
  function movePointerOnto(anchor: HTMLElement) {
    act(() => {
      fireEvent.pointerOver(anchor)
      hover(wrapperOf(anchor))
      hover(anchor)
    })
  }

  function movePointerOff(anchor: HTMLElement) {
    act(() => {
      fireEvent.pointerOut(anchor)
      unhover(anchor)
      unhover(wrapperOf(anchor))
    })
  }

  function touchPointer(type: 'pointerOver' | 'pointerOut', node: HTMLElement) {
    const event = createEvent[type](node)
    Object.defineProperty(event, 'pointerType', { value: 'touch' })
    fireEvent(node, event)
  }

  function OptionsMenu({ onDismiss }: { onDismiss: () => void }) {
    const [open, setOpen] = useState(false)
    return (
      <Menu
        visible={open}
        onDismiss={() => setOpen(false)}
        anchor={
          <Tooltip
            onDismiss={onDismiss}
            anchor={
              <IconButton
                icon="dots-vertical"
                accessibilityLabel="More options"
                onPress={() => setOpen(true)}
              />
            }
          >
            Sort and filter
          </Tooltip>
        }
      >
        <Menu.Item label="Newest first" />
      </Menu>
    )
  }

  it('hides a plain tooltip on hover out, before its duration', () => {
    const onDismiss = jest.fn()
    const button = renderTooltip({ onDismiss })

    movePointerOnto(button)
    expect(screen.getByRole('tooltip')).toBeTruthy()

    movePointerOff(button)
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(button.getAttribute('aria-describedby')).toBeNull()
  })

  it('stays closed when its anchor opens a Menu that covers the anchor', () => {
    const onDismiss = jest.fn()
    renderWeb(
      <PortalHost>
        <OptionsMenu onDismiss={onDismiss} />
      </PortalHost>,
    )
    const button = screen.getByRole('button', { name: 'More options' })

    movePointerOnto(button)
    expect(button.getAttribute('aria-describedby')).not.toBeNull()

    click(button)
    expect(screen.getByRole('menu')).toBeTruthy()
    expect(button.getAttribute('aria-describedby')).toBeNull()

    // The menu's dismiss region is now under the pointer.
    movePointerOff(button)
    expect(button.getAttribute('aria-describedby')).toBeNull()
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('stays closed when the pointer leaves after its duration hid it', () => {
    jest.useFakeTimers()
    const button = renderTooltip({})

    movePointerOnto(button)
    act(() => {
      jest.advanceTimersByTime(PLAIN_TOOLTIP_DURATION)
    })
    expect(button.getAttribute('aria-describedby')).toBeNull()

    movePointerOff(button)
    expect(button.getAttribute('aria-describedby')).toBeNull()
  })

  it('takes no hover from a touch pointer', () => {
    ;(window.matchMedia(NO_HOVER) as { matches: boolean }).matches = true
    jest.useFakeTimers()
    const button = renderTooltip({})

    touchPointer('pointerOver', button)
    expect(screen.queryByRole('tooltip')).toBeNull()

    holdMouse(button)
    touchPointer('pointerOut', button)
    expect(button.getAttribute('aria-describedby')).not.toBeNull()
  })

  it('presses the anchor after a mouse press held past the long-press delay', () => {
    jest.useFakeTimers()
    const onPress = jest.fn()
    const button = renderTooltip({ onPress })

    holdMouse(button)
    fireEvent.mouseUp(button, { button: 0 })
    fireEvent.click(button, { button: 0 })

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('opens on a long press on a device with no hover', () => {
    ;(window.matchMedia(NO_HOVER) as { matches: boolean }).matches = true
    jest.useFakeTimers()
    const button = renderTooltip({})

    holdMouse(button)

    expect(screen.getByRole('tooltip')).toBeTruthy()
  })
})
