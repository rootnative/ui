import { lightTheme } from '@rootnative/core/material'
import { useInterpolatedStyle, useMotionValue } from '@rootnative/inertia'
import { renderSettled, renderWithTheme } from '@rootnative/utils/test'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { I18nManager, StyleSheet } from 'react-native'
import { PRESSED_HALF, REST_HALF } from '../slider/geometry'
import { Slider } from '../slider/Slider'
import { ThumbSlot } from '../slider/slots'
import {
  SLIDER_THUMB_WIDTH,
  SLIDER_THUMB_WIDTH_PRESSED,
  SLIDER_TICK_SIZE,
  SLIDER_TRACK_HEIGHT,
} from '../slider/styles'
import type { SliderProps, SliderValue } from '../slider/types'

// Spy on the real hook rather than replacing it: the assertion below is about
// the options `ThumbSlot` passes, and the component must still render.
jest.mock('@rootnative/inertia', () => {
  const actual = jest.requireActual('@rootnative/inertia')
  return {
    ...actual,
    useInterpolatedStyle: jest.fn(actual.useInterpolatedStyle),
  }
})

describe('Slider', () => {
  it('renders with adjustable role', () => {
    renderWithTheme(<Slider defaultValue={0.5} />)
    expect(screen.getByRole('adjustable')).toBeTruthy()
  })

  it('reports the current value unrounded via accessibilityValue', () => {
    renderWithTheme(<Slider defaultValue={0.42} />)
    const slider = screen.getByRole('adjustable')
    expect(slider.props.accessibilityValue).toEqual(
      expect.objectContaining({ min: 0, max: 1, now: 0.42 }),
    )
  })

  it('claims the keys it handles so the page does not scroll', () => {
    const onValueChange = jest.fn()
    renderWithTheme(
      <Slider
        minimumValue={0}
        maximumValue={100}
        defaultValue={50}
        onValueChange={onValueChange}
      />,
    )
    const slider = screen.getByRole('adjustable')
    const preventDefault = jest.fn()

    fireEvent(slider, 'keyDown', {
      nativeEvent: { key: 'End' },
      preventDefault,
    })
    expect(onValueChange).toHaveBeenCalledWith(100)
    expect(preventDefault).toHaveBeenCalledTimes(1)

    fireEvent(slider, 'keyDown', { nativeEvent: { key: ' ' }, preventDefault })
    fireEvent(slider, 'keyDown', { nativeEvent: { key: 'a' }, preventDefault })
    expect(preventDefault).toHaveBeenCalledTimes(1)
  })

  it('uses integer-bound min/max from props', () => {
    renderWithTheme(
      <Slider minimumValue={0} maximumValue={100} defaultValue={50} />,
    )
    const slider = screen.getByRole('adjustable')
    expect(slider.props.accessibilityValue).toEqual(
      expect.objectContaining({ min: 0, max: 100, now: 50 }),
    )
  })

  it('reports disabled state', () => {
    renderWithTheme(<Slider disabled />)
    const slider = screen.getByRole('adjustable')
    expect(slider.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    )
  })

  it('exposes increment/decrement accessibility actions', () => {
    renderWithTheme(<Slider defaultValue={0.5} />)
    const slider = screen.getByRole('adjustable')
    const actionNames = (slider.props.accessibilityActions ?? []).map(
      (a: { name: string }) => a.name,
    )
    expect(actionNames).toEqual(
      expect.arrayContaining(['increment', 'decrement']),
    )
  })

  it('calls onValueChange on increment a11y action', () => {
    const onValueChange = jest.fn()
    renderWithTheme(
      <Slider
        minimumValue={0}
        maximumValue={100}
        step={10}
        defaultValue={20}
        onValueChange={onValueChange}
      />,
    )
    const slider = screen.getByRole('adjustable')
    fireEvent(slider, 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    })
    expect(onValueChange).toHaveBeenCalledWith(30)
  })

  it('calls onValueChange on decrement a11y action', () => {
    const onValueChange = jest.fn()
    renderWithTheme(
      <Slider
        minimumValue={0}
        maximumValue={100}
        step={10}
        defaultValue={20}
        onValueChange={onValueChange}
      />,
    )
    const slider = screen.getByRole('adjustable')
    fireEvent(slider, 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    })
    expect(onValueChange).toHaveBeenCalledWith(10)
  })

  it('clamps at maximumValue on increment', () => {
    const onValueChange = jest.fn()
    renderWithTheme(
      <Slider
        minimumValue={0}
        maximumValue={100}
        step={10}
        defaultValue={100}
        onValueChange={onValueChange}
      />,
    )
    const slider = screen.getByRole('adjustable')
    fireEvent(slider, 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    })
    expect(onValueChange).not.toHaveBeenCalled()
  })

  describe('with a fractional step', () => {
    const incrementFrom = (props: SliderProps, times = 1) => {
      const onValueChange = jest.fn()
      renderWithTheme(<Slider {...props} onValueChange={onValueChange} />)
      for (let i = 0; i < times; i++) {
        fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
          nativeEvent: { actionName: 'increment' },
        })
      }
      return onValueChange.mock.calls.map(([value]) => value)
    }

    it('gives each value with no float error', () => {
      expect(incrementFrom({ step: 0.1, defaultValue: 0 }, 10)).toEqual([
        0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1,
      ])
    })

    it('keeps the decimals of a minimumValue that has more than the step', () => {
      expect(
        incrementFrom({
          minimumValue: 0.25,
          maximumValue: 2.25,
          step: 0.5,
          defaultValue: 0.25,
        }),
      ).toEqual([0.75])
    })

    it('reads the decimals of a step in exponent notation', () => {
      expect(
        incrementFrom(
          { maximumValue: 1e-6, step: 1e-7, defaultValue: 2e-7 },
          1,
        ),
      ).toEqual([3e-7])
    })

    // -0.9 + 3 * 0.3 is -1.1e-16, which rounds to -0.
    it('gives 0 and not -0 at the middle of a symmetric range', () => {
      expect(
        incrementFrom({
          minimumValue: -0.9,
          maximumValue: 0.9,
          step: 0.3,
          defaultValue: -0.3,
        }),
      ).toEqual([0])
    })

    it('marks each tick up to the value as active', () => {
      const { root } = renderSettled(<Slider step={0.1} defaultValue={0.3} />)
      const ticksOf = (color: string) =>
        root
          .findAll((node) => typeof node.type === 'string')
          .map((node) => StyleSheet.flatten(node.props.style))
          .filter(
            (style) =>
              style?.width === SLIDER_TICK_SIZE &&
              style.backgroundColor === color,
          )

      expect(ticksOf(lightTheme.colors.onPrimary)).toHaveLength(4)
      expect(ticksOf(lightTheme.colors.onSurfaceVariant)).toHaveLength(7)
    })
  })

  describe('the default value label', () => {
    const labelOf = (props: SliderProps) => {
      renderWithTheme(<Slider {...props} />)
      return screen.getByRole('adjustable').props.accessibilityValue.text
    }

    it.each([
      { step: 0.1, value: 1, label: '1.0' },
      { step: 0.25, value: 0.25, label: '0.25' },
      { step: 2.5, value: 7.5, label: '7.5' },
      { step: 10, value: 30, label: '30' },
    ])('shows $value as $label for a step of $step', (row) => {
      expect(
        labelOf({ maximumValue: 100, step: row.step, value: row.value }),
      ).toBe(row.label)
    })

    it('shows the decimals of a minimumValue that has more than the step', () => {
      expect(
        labelOf({ minimumValue: 0.5, maximumValue: 9.5, step: 1, value: 1.5 }),
      ).toBe('1.5')
    })

    it('stays short for a step with no short decimal form', () => {
      expect(labelOf({ step: 1 / 3, value: 1 / 3 })).toBe('0.3')
    })

    it('shows 0 and not -0 for a value just below zero', () => {
      expect(
        labelOf({ minimumValue: -10, maximumValue: 10, step: 1, value: -0.4 }),
      ).toBe('0')
    })

    it('shows at most 2 decimals with no step', () => {
      expect(labelOf({ value: 0.4567 })).toBe('0.46')
    })
  })

  describe('when the parent owns the value', () => {
    const step = (name: 'increment' | 'decrement', index = 0) =>
      fireEvent(
        screen.getAllByRole('adjustable')[index],
        'accessibilityAction',
        { nativeEvent: { actionName: name } },
      )

    const valuesOf = (onValueChange: jest.Mock) =>
      onValueChange.mock.calls.map(([value]) => value)

    function Accepting({ onValueChange }: Pick<SliderProps, 'onValueChange'>) {
      const [value, setValue] = useState<SliderValue>(50)
      return (
        <Slider
          maximumValue={100}
          step={10}
          value={value}
          onValueChange={(next) => {
            onValueChange?.(next)
            setValue(next)
          }}
        />
      )
    }

    const track = () =>
      screen.root.findAll(
        (node) =>
          typeof node.type === 'string' &&
          typeof node.props.onLayout === 'function',
      )[0]
    const layOutTrack = () =>
      fireEvent(track(), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 104, height: 48 } },
      })

    // PanResponder reads the touch history, and drops a move whose time stamp
    // it has seen.
    let time = 0
    const touch = (type: 'Grant' | 'Move' | 'Release', x: number) => {
      time += 1
      fireEvent(track(), `responder${type}`, {
        nativeEvent: { locationX: x },
        touchHistory: {
          touchBank: [],
          numberActiveTouches: 0,
          indexOfSingleActiveTouch: -1,
          mostRecentTimeStamp: time,
        },
      })
    }

    it('starts the next step from the value of the parent after a rejected change', () => {
      const onValueChange = jest.fn()
      renderWithTheme(
        <Slider
          maximumValue={100}
          step={10}
          value={50}
          onValueChange={onValueChange}
        />,
      )
      step('increment')
      step('increment')
      expect(valuesOf(onValueChange)).toEqual([60, 60])
    })

    it('keeps a rejected value of one thumb out of a change of the other', () => {
      const onValueChange = jest.fn()
      renderWithTheme(
        <Slider
          maximumValue={100}
          step={10}
          value={[20, 80]}
          onValueChange={onValueChange}
        />,
      )
      step('increment', 0)
      step('decrement', 1)
      expect(valuesOf(onValueChange)).toEqual([
        [30, 80],
        [20, 70],
      ])
    })

    it('reports a second drag to a value that the parent rejected', () => {
      const onValueChange = jest.fn()
      renderWithTheme(
        <Slider
          maximumValue={100}
          step={10}
          value={50}
          onValueChange={onValueChange}
        />,
      )
      layOutTrack()
      touch('Grant', 82)
      touch('Release', 82)
      onValueChange.mockClear()
      touch('Grant', 82)
      expect(valuesOf(onValueChange)).toEqual([80])
    })

    it('reports a step once when two moves come before the parent renders', () => {
      const onValueChange = jest.fn()
      renderWithTheme(<Accepting onValueChange={onValueChange} />)
      layOutTrack()
      act(() => {
        touch('Grant', 82)
        touch('Move', 83)
      })
      expect(valuesOf(onValueChange)).toEqual([80])
    })

    it('adds up two steps that come before the parent renders', () => {
      const onValueChange = jest.fn()
      renderWithTheme(<Accepting onValueChange={onValueChange} />)
      act(() => {
        step('increment')
        step('increment')
      })
      expect(valuesOf(onValueChange)).toEqual([60, 70])
    })
  })

  it('does not adjust when disabled', () => {
    const onValueChange = jest.fn()
    renderWithTheme(
      <Slider defaultValue={0.5} disabled onValueChange={onValueChange} />,
    )
    const slider = screen.getByRole('adjustable')
    fireEvent(slider, 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    })
    expect(onValueChange).not.toHaveBeenCalled()
  })

  describe('range mode', () => {
    const renderRange = (props: Partial<SliderProps> = {}) => {
      const onValueChange = jest.fn()
      renderWithTheme(
        <Slider
          minimumValue={0}
          maximumValue={100}
          step={10}
          defaultValue={[20, 80]}
          onValueChange={onValueChange}
          {...props}
        />,
      )
      const [start, end] = screen.getAllByRole('adjustable')
      return { start: start!, end: end!, onValueChange }
    }
    const perform = (node: ReturnType<typeof screen.getByRole>, name: string) =>
      fireEvent(node, 'accessibilityAction', {
        nativeEvent: { actionName: name },
      })

    it('gives each thumb its own control, with a range that ends at the other thumb', () => {
      const { start, end } = renderRange()
      expect(screen.getAllByRole('adjustable')).toHaveLength(2)
      expect(start.props.accessibilityLabel).toBe('Minimum')
      expect(start.props.accessibilityValue).toEqual({
        min: 0,
        max: 80,
        now: 20,
        text: '20',
      })
      expect(end.props.accessibilityLabel).toBe('Maximum')
      expect(end.props.accessibilityValue).toEqual({
        min: 20,
        max: 100,
        now: 80,
        text: '80',
      })
    })

    it('an increment on the end thumb moves the high value only', () => {
      const { end, onValueChange } = renderRange()
      perform(end, 'increment')
      expect(onValueChange).toHaveBeenLastCalledWith([20, 90])
    })

    it('a decrement on the start thumb moves the low value only', () => {
      const { start, onValueChange } = renderRange()
      perform(start, 'decrement')
      expect(onValueChange).toHaveBeenLastCalledWith([10, 80])
    })

    it('a thumb stops at the other thumb', () => {
      const { start, onValueChange } = renderRange({
        defaultValue: [70, 80],
      })
      perform(start, 'increment')
      perform(start, 'increment')
      expect(onValueChange).toHaveBeenLastCalledWith([80, 80])
    })

    it('joins the slider label and the thumb label', () => {
      const { start, end } = renderRange({
        accessibilityLabel: 'Runtime',
        endThumbAccessibilityLabel: 'Longest',
      })
      expect(start.props.accessibilityLabel).toBe('Runtime, Minimum')
      expect(end.props.accessibilityLabel).toBe('Runtime, Longest')
    })

    it('keeps the thumbs out of a wrapper that VoiceOver would read as one element', () => {
      const { start, end } = renderRange()
      const wrappers = screen.root.findAll(
        (node) =>
          typeof node.type === 'string' && node.props.accessible === false,
      )
      const wrapper = wrappers.find(
        (node) => node.findAll((child) => child === start).length > 0,
      )
      expect(wrapper).toBeDefined()
      expect(wrapper!.findAll((child) => child === end)).toHaveLength(1)
    })

    it('a disabled range slider ignores the actions of both thumbs', () => {
      const { start, end, onValueChange } = renderRange({ disabled: true })
      perform(start, 'increment')
      perform(end, 'decrement')
      expect(onValueChange).not.toHaveBeenCalled()
    })
  })

  it('emits onSlidingComplete on accessibility action', () => {
    const onSlidingComplete = jest.fn()
    renderWithTheme(
      <Slider
        minimumValue={0}
        maximumValue={100}
        step={10}
        defaultValue={50}
        onSlidingComplete={onSlidingComplete}
      />,
    )
    const slider = screen.getByRole('adjustable')
    fireEvent(slider, 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    })
    expect(onSlidingComplete).toHaveBeenCalledWith(60)
  })

  it('uses a custom formatValueLabel for the accessibility text', () => {
    renderWithTheme(
      <Slider
        minimumValue={0}
        maximumValue={100}
        defaultValue={50}
        formatValueLabel={(v) => `${v}%`}
      />,
    )
    const slider = screen.getByRole('adjustable')
    expect(slider.props.accessibilityValue).toEqual(
      expect.objectContaining({ text: '50%' }),
    )
  })
})

const THUMB_CENTER_X = 100

function ThumbAt({ pressed }: { pressed: number }) {
  const value = useMotionValue(pressed)
  return (
    <ThumbSlot
      thumbId="low"
      centerX={THUMB_CENTER_X}
      pressed={value}
      baseStyle={{}}
      disabledStyle={undefined}
    />
  )
}

/**
 * `ThumbSlot` must interpolate with `extrapolate: 'extend'`, not the default
 * `'clamp'`. `pressed` rides `spring-fast-spatial`, which is underdamped and
 * overshoots both ends, and `evalEdge` extrapolates that same value unclamped
 * for the track segments and the stop indicators. A clamped thumb would sit
 * still at its endpoint while the track around it kept moving, for the length
 * of every settle.
 *
 * This asserts the **options passed**, not the numbers produced, and that is
 * deliberate: `@rootnative/inertia/jest-setup` stubs `interpolate` as
 * `value >= 1 ? last : first`, a binary step that ignores the input range and
 * the extrapolation config entirely. Rendered output therefore cannot tell
 * `'extend'` from `'clamp'` — an assertion on a measured width would pass
 * against either and prove nothing. The call is the only observable difference
 * in this environment; the rendered behaviour needs a device.
 */
describe('Slider thumb extrapolation', () => {
  const mockedHook = useInterpolatedStyle as jest.MockedFunction<
    typeof useInterpolatedStyle
  >

  beforeEach(() => {
    mockedHook.mockClear()
  })

  it('asks for `extend` so the thumb tracks the segments through overshoot', () => {
    renderWithTheme(<ThumbAt pressed={0} />)

    expect(mockedHook).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        width: [SLIDER_THUMB_WIDTH, SLIDER_THUMB_WIDTH_PRESSED],
        borderRadius: [REST_HALF, PRESSED_HALF],
      }),
      { extrapolate: 'extend' },
    )
  })

  it('offsets `left` by half the thumb width at each end', () => {
    renderWithTheme(<ThumbAt pressed={0} />)

    // Read the recorded map directly rather than matching the whole call, so
    // this case fails only on the geometry and not on a missing option — that
    // is the case above's job.
    const [, map] = mockedHook.mock.calls[0]
    expect(map.left).toEqual([
      THUMB_CENTER_X - REST_HALF,
      THUMB_CENTER_X - PRESSED_HALF,
    ])
  })

  describe('in RTL', () => {
    const original = I18nManager.isRTL
    afterEach(() => {
      Object.defineProperty(I18nManager, 'isRTL', {
        value: original,
        configurable: true,
      })
    })

    it('increment still raises the value', () => {
      Object.defineProperty(I18nManager, 'isRTL', {
        value: true,
        configurable: true,
      })
      const onValueChange = jest.fn()
      renderWithTheme(
        <Slider
          minimumValue={0}
          maximumValue={100}
          step={1}
          defaultValue={50}
          onValueChange={onValueChange}
        />,
      )
      fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
        nativeEvent: { actionName: 'increment' },
      })
      expect(onValueChange).toHaveBeenLastCalledWith(51)
    })

    // React Native swaps `left` in RTL, so the platform mirrors the track.
    // The segments stay in LTR order here: the active one starts at 0.
    it('keeps the active track before the thumb, for the platform to mirror', () => {
      Object.defineProperty(I18nManager, 'isRTL', {
        value: true,
        configurable: true,
      })
      const { root, flush } = renderSettled(<Slider defaultValue={0.25} />)
      const track = root.findAll(
        (node) =>
          typeof node.type === 'string' &&
          typeof node.props.onLayout === 'function',
      )[0]
      fireEvent(track, 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 48 } },
      })
      flush()

      const leftOf = (color: string) =>
        root
          .findAll((node) => typeof node.type === 'string')
          .map((node) => StyleSheet.flatten(node.props.style))
          .filter(
            (style) =>
              style?.backgroundColor === color &&
              style.height === SLIDER_TRACK_HEIGHT &&
              typeof style.left === 'number',
          )
          .map((style) => style.left)

      const active = leftOf(lightTheme.colors.primary)
      const inactive = leftOf(lightTheme.colors.surfaceContainerHighest)
      expect(active).toEqual([0])
      expect(inactive).toHaveLength(1)
      expect(inactive[0]).toBeGreaterThan(70)
    })
  })
})
