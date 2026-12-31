import { lightTheme } from '@rootnative/core/material'
import { renderSettled, renderWithTheme } from '@rootnative/utils/test'
import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import type { ReactTestInstance } from 'react-test-renderer'
import { FABMenu } from '../fab-menu'
import type { FABMenuProps } from '../fab-menu'

const { colors, shape } = lightTheme

const flat = (node: ReactTestInstance) =>
  StyleSheet.flatten(node.props.style) ?? {}

const toggle = () => screen.getByLabelText('Actions')

/** The view that the FAB morphs: the first one above the button with a width. */
const frame = () => {
  let node = toggle().parent
  while (node) {
    if (typeof node.type === 'string' && flat(node).width !== undefined) {
      return node
    }
    node = node.parent
  }
  throw new Error('no toggle frame')
}

/** The view behind the button that holds the color and the shadow. */
const carrier = () => {
  const button = toggle()
  const [found] = frame().findAll(
    (node) =>
      typeof node.type === 'string' &&
      node !== button &&
      flat(node).backgroundColor !== undefined &&
      flat(node).borderWidth === undefined,
  )
  if (!found) throw new Error('no carrier')
  return flat(found)
}

function menu(props: Partial<FABMenuProps> = {}, onReply = jest.fn()) {
  return (
    <FABMenu icon="plus" accessibilityLabel="Actions" {...props}>
      <FABMenu.Item icon="reply" label="Reply" onPress={onReply} />
      <FABMenu.Item icon="forward" label="Forward" />
      <FABMenu.Item icon="archive" label="Archive" />
    </FABMenu>
  )
}

describe('FABMenu', () => {
  it('starts closed: a FAB that reports a closed menu, and no items', () => {
    renderSettled(menu())
    expect(toggle().props.accessibilityRole).toBe('button')
    expect(toggle().props.accessibilityState?.expanded).toBe(false)
    expect(flat(frame())).toMatchObject({ width: 56, height: 56 })
    expect(carrier()).toMatchObject({
      backgroundColor: colors.primaryContainer,
      borderRadius: shape.cornerLarge,
    })
    expect(screen.queryByText('Reply')).toBeNull()
  })

  // FabBaselineTokens, FabMediumTokens and FabLargeTokens (41.1.19); the
  // close button is FabMenuBaselineTokens.CloseButtonContainerHeight.
  it.each([
    { size: 'baseline', side: 56, corner: shape.cornerLarge },
    { size: 'medium', side: 80, corner: shape.cornerLarge * 1.25 },
    { size: 'large', side: 96, corner: shape.cornerExtraLarge },
  ] as const)(
    'turns the $side dp FAB into the 56dp close button',
    ({ size, side, corner }) => {
      const { flush } = renderSettled(menu({ size }))
      expect(flat(frame())).toMatchObject({ width: side, height: side })
      expect(carrier().borderRadius).toBe(corner)

      fireEvent.press(toggle())
      flush()
      expect(toggle().props.accessibilityState?.expanded).toBe(true)
      expect(flat(frame())).toMatchObject({ width: 56, height: 56 })
      expect(carrier()).toMatchObject({
        backgroundColor: colors.primary,
        borderRadius: 28,
      })
      expect(screen.getByText('Reply')).toBeTruthy()
      expect(screen.getByLabelText('Archive').props.accessibilityRole).toBe(
        'button',
      )
    },
  )

  it('runs the item, then closes the menu', () => {
    const onReply = jest.fn()
    const onOpenChange = jest.fn()
    const { flush } = renderSettled(
      menu({ defaultOpen: true, onOpenChange }, onReply),
    )
    fireEvent.press(screen.getByLabelText('Reply'))
    flush()
    expect(onReply).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(toggle().props.accessibilityState?.expanded).toBe(false)
    expect(screen.queryByText('Reply')).toBeNull()
  })

  it('leaves a controlled menu to its owner', () => {
    const onOpenChange = jest.fn()
    const { flush } = renderSettled(menu({ open: true, onOpenChange }))
    fireEvent.press(toggle())
    flush()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(toggle().props.accessibilityState?.expanded).toBe(true)
    expect(screen.getByText('Reply')).toBeTruthy()
  })

  it('gives the FAB, the close button and the items the variant colors', () => {
    const { flush } = renderSettled(menu({ variant: 'secondary' }))
    expect(carrier().backgroundColor).toBe(colors.secondaryContainer)
    fireEvent.press(toggle())
    flush()
    expect(carrier().backgroundColor).toBe(colors.secondary)
    expect(flat(screen.getByLabelText('Reply')).backgroundColor).toBe(
      colors.secondaryContainer,
    )
    expect(flat(screen.getByText('Reply')).color).toBe(
      colors.onSecondaryContainer,
    )
  })

  it('keeps a containerColor while the menu opens', () => {
    const { flush } = renderSettled(menu({ containerColor: '#123456' }))
    expect(carrier().backgroundColor).toBe('#123456')
    fireEvent.press(toggle())
    flush()
    expect(carrier().backgroundColor).toBe('#123456')
  })

  it('shows the items from the FAB up, one step apart', () => {
    const withDelay = jest.spyOn(Reanimated, 'withDelay')
    const { flush } = renderSettled(menu())
    withDelay.mockClear()
    fireEvent.press(toggle())
    flush()
    // Two springs (width and fade) per item, in render order: the top item
    // waits longest, and the lowest starts at once, with no delay.
    const delays = withDelay.mock.calls.map((call) => call[0])
    expect(delays).toEqual([50, 50, 25, 25])
    withDelay.mockRestore()
  })

  it('puts each item width at the width of its content', () => {
    renderSettled(menu({ defaultOpen: true }))
    fireEvent(screen.getByText('Reply'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 120, height: 56 } },
    })
    expect(flat(screen.getByLabelText('Reply')).width).toBe(120)
  })

  it('needs a FABMenu around an item', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {})
    expect(() =>
      renderWithTheme(<FABMenu.Item icon="reply" label="Reply" />),
    ).toThrow('must be rendered inside a <FABMenu>')
    error.mockRestore()
  })
})
