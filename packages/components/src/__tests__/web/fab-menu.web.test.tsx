/**
 * What react-native-web does with a `FABMenu`: the open state in the DOM, the
 * focus order, Escape, and the side an item grows from under
 * `<html dir="rtl">`, where a logical key resolves as LTR.
 */
import { act, fireEvent, screen } from '@testing-library/react'
import { FABMenu } from '../../fab-menu'
import type { FABMenuProps } from '../../fab-menu'
import { renderWeb } from './render-web'

afterEach(() => {
  document.documentElement.removeAttribute('dir')
})

const fab = () => screen.getByRole('button', { name: 'Actions' })

function menu(props: Partial<FABMenuProps> = {}) {
  return (
    <FABMenu icon="plus" accessibilityLabel="Actions" {...props}>
      <FABMenu.Item icon="reply" label="Reply" />
      <FABMenu.Item icon="archive" label="Archive" />
    </FABMenu>
  )
}

describe('FABMenu in the DOM', () => {
  it('reports the open state on the FAB', () => {
    renderWeb(menu())
    expect(fab().getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(fab())
    expect(fab().getAttribute('aria-expanded')).toBe('true')
  })

  // The FAB comes first in the DOM and shows below the items, so Tab goes
  // from the FAB to the items, top to bottom, as in Compose.
  it('puts the FAB before the items in the focus order', () => {
    renderWeb(menu({ defaultOpen: true }))
    const order = screen
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'))
    expect(order).toEqual(['Actions', 'Reply', 'Archive'])
  })

  it('closes on Escape from an item and gives the focus back to the FAB', () => {
    const onOpenChange = jest.fn()
    renderWeb(menu({ defaultOpen: true, onOpenChange }))
    const item = screen.getByRole('button', { name: 'Reply' })
    act(() => item.focus())
    fireEvent.keyDown(item, { key: 'Escape' })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(fab().getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(fab())
  })

  // A static export keeps the ids of the server in the DOM, and `useId` can
  // give another value in the browser.
  it('gives the focus back when the FAB has the id of the server', () => {
    renderWeb(menu({ defaultOpen: true }))
    fab().id = 'server-id'
    const item = screen.getByRole('button', { name: 'Reply' })
    act(() => item.focus())
    fireEvent.click(item)
    expect(document.activeElement).toBe(fab())
  })

  it('leaves Escape alone while the menu is closed', () => {
    const onOpenChange = jest.fn()
    renderWeb(menu({ onOpenChange }))
    fireEvent.keyDown(fab(), { key: 'Escape' })
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  // An item grows from the edge of `align`. The track inside it holds the
  // content at that edge: the right one for `end` in LTR, the left one
  // under dir="rtl".
  it.each([
    { dir: 'ltr', align: 'end', side: 'right' },
    { dir: 'rtl', align: 'end', side: 'left' },
    { dir: 'ltr', align: 'start', side: 'left' },
    { dir: 'rtl', align: 'start', side: 'right' },
  ] as const)(
    'anchors an item at the $side for align="$align" under dir="$dir"',
    ({ dir, align, side }) => {
      document.documentElement.setAttribute('dir', dir)
      renderWeb(menu({ defaultOpen: true, align }))
      const track = screen.getByText('Reply').parentElement?.parentElement
      if (!(track instanceof HTMLElement)) throw new Error('no item track')
      expect(track.style.getPropertyValue(side)).toBe('0px')
    },
  )
})
