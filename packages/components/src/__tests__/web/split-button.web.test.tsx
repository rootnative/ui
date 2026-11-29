/**
 * What react-native-web does with a `SplitButton`: the expanded state in the
 * DOM, and the side of the outer corners under `<html dir="rtl">`, where a
 * logical corner key resolves as LTR.
 */
import { screen } from '@testing-library/react'
import { I18nManager } from 'react-native'
import { SplitButton } from '../../split-button'
import { renderWeb } from './render-web'

const i18n = I18nManager as unknown as { doLeftAndRightSwapInRTL?: boolean }

afterEach(() => {
  document.documentElement.removeAttribute('dir')
  delete i18n.doLeftAndRightSwapInRTL
})

const leading = () => screen.getByRole('button', { name: 'Save' })
const trailing = () => screen.getByRole('button', { name: 'More options' })

function corners(element: HTMLElement) {
  const computed = getComputedStyle(element)
  return {
    topLeft: computed.borderTopLeftRadius,
    bottomLeft: computed.borderBottomLeftRadius,
    topRight: computed.borderTopRightRadius,
    bottomRight: computed.borderBottomRightRadius,
  }
}

const PILL_LEFT = {
  topLeft: '20px',
  bottomLeft: '20px',
  topRight: '4px',
  bottomRight: '4px',
}
const PILL_RIGHT = {
  topLeft: '4px',
  bottomLeft: '4px',
  topRight: '20px',
  bottomRight: '20px',
}

function renderSplit(expanded?: boolean) {
  return renderWeb(
    <SplitButton expanded={expanded} trailingAccessibilityLabel="More options">
      Save
    </SplitButton>,
  )
}

describe('SplitButton in the DOM', () => {
  it('renders two buttons, and aria-expanded on the trailing one only', () => {
    renderSplit(true)
    expect(screen.getAllByRole('button')).toHaveLength(2)
    expect(trailing().getAttribute('aria-expanded')).toBe('true')
    expect(leading().hasAttribute('aria-expanded')).toBe(false)
  })

  it('reports a closed menu as aria-expanded="false"', () => {
    renderSplit()
    expect(trailing().getAttribute('aria-expanded')).toBe('false')
  })
})

describe('SplitButton corners', () => {
  it('rounds the outer corners in LTR', () => {
    renderSplit()
    expect(corners(leading())).toEqual(PILL_LEFT)
    expect(corners(trailing())).toEqual(PILL_RIGHT)
  })

  it('mirrors them under dir="rtl"', () => {
    document.documentElement.setAttribute('dir', 'rtl')
    renderSplit()
    expect(corners(leading())).toEqual(PILL_RIGHT)
    expect(corners(trailing())).toEqual(PILL_LEFT)
  })

  it('leaves the mirror to a runtime that swaps left and right', () => {
    i18n.doLeftAndRightSwapInRTL = true
    document.documentElement.setAttribute('dir', 'rtl')
    renderSplit()
    // react-native-web resolves the logical key as LTR, and a runtime that
    // swaps then moves it to the other side.
    expect(corners(leading())).toEqual(PILL_LEFT)
  })
})
