import { lightTheme } from '@rootnative/core/material'
import { renderSettled, renderWithTheme } from '@rootnative/utils/test'
import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import { FAB } from '../fab/FAB'

describe('FAB', () => {
  it('renders with the button accessibility role', () => {
    renderWithTheme(<FAB icon="plus" accessibilityLabel="Add" />)
    expect(screen.getByRole('button')).toBeTruthy()
  })

  it('uses the label as the accessible name in extended mode', () => {
    renderWithTheme(<FAB icon="plus" label="Compose" />)
    expect(screen.getByRole('button').props.accessibilityLabel).toBe('Compose')
  })

  it('calls onPress when pressed', () => {
    const onPress = jest.fn()
    renderWithTheme(
      <FAB icon="plus" accessibilityLabel="Add" onPress={onPress} />,
    )
    fireEvent.press(screen.getByRole('button'))
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn()
    renderWithTheme(
      <FAB icon="plus" accessibilityLabel="Add" onPress={onPress} disabled />,
    )
    fireEvent.press(screen.getByRole('button'))
    expect(onPress).not.toHaveBeenCalled()
  })

  it('renders the label text in extended mode', () => {
    renderWithTheme(<FAB icon="plus" label="Compose" />)
    expect(screen.getByText('Compose')).toBeTruthy()
  })

  describe('overrides', () => {
    it('applies containerColor to the container background', () => {
      renderWithTheme(
        <FAB icon="plus" accessibilityLabel="Add" containerColor="#FF0000" />,
      )
      const button = screen.getByRole('button')
      const flatStyle = StyleSheet.flatten(button.props.style)
      expect(flatStyle.backgroundColor).toBe('#FF0000')
    })

    it('applies contentColor to the icon', () => {
      renderWithTheme(
        <FAB icon="plus" accessibilityLabel="Add" contentColor="#00FF00" />,
      )
      const icon = screen.getByText('plus', { includeHiddenElements: true })
      expect(icon.props.color).toBe('#00FF00')
    })

    it('applies the style prop to the container', () => {
      renderWithTheme(
        <FAB icon="plus" accessibilityLabel="Add" style={{ opacity: 0.5 }} />,
      )
      const button = screen.getByRole('button')
      const flatStyle = StyleSheet.flatten(button.props.style)
      expect(flatStyle.opacity).toBe(0.5)
    })
  })

  describe('sizes', () => {
    const box = (label: string) =>
      StyleSheet.flatten(screen.getByLabelText(label).props.style)
    const iconSize = (name: string) =>
      screen.getByText(name, { includeHiddenElements: true }).props.size
    const { cornerMedium, cornerLarge, cornerExtraLarge } = lightTheme.shape

    it('is the 56dp baseline FAB with no size', () => {
      renderWithTheme(
        <>
          <FAB icon="plus" accessibilityLabel="default" />
          <FAB icon="plus" size="baseline" accessibilityLabel="baseline" />
        </>,
      )
      for (const label of ['default', 'baseline']) {
        expect(box(label)).toMatchObject({
          width: 56,
          height: 56,
          borderRadius: cornerLarge,
        })
      }
    })

    // FabSmallTokens, FabMediumTokens and FabLargeTokens (41.1.19).
    it.each([
      { size: 'small', box: 40, corner: cornerMedium, icon: 24 },
      { size: 'medium', box: 80, corner: cornerLarge * 1.25, icon: 28 },
      { size: 'large', box: 96, corner: cornerExtraLarge, icon: 36 },
    ] as const)(
      'is $box dp with a $corner dp corner and a $icon dp icon at $size',
      ({ size, box: side, corner, icon }) => {
        renderWithTheme(
          <FAB icon="star" size={size} accessibilityLabel={size} />,
        )
        expect(box(size)).toMatchObject({
          width: side,
          height: side,
          borderRadius: corner,
        })
        expect(iconSize('star')).toBe(icon)
      },
    )

    // ExtendedFabMediumTokens and ExtendedFabLargeTokens (41.1.19). The
    // 56dp extended FAB keeps the M3 layout: 16 / 20 sides, `labelLarge`.
    it.each([
      {
        size: 'small',
        height: 56,
        corner: cornerLarge,
        start: 16,
        end: 20,
        minWidth: 80,
        type: lightTheme.typography.labelLarge,
      },
      {
        size: 'medium',
        height: 80,
        corner: cornerLarge * 1.25,
        start: 26,
        end: 26,
        minWidth: 80,
        type: lightTheme.typography.titleLarge,
      },
      {
        size: 'large',
        height: 96,
        corner: cornerExtraLarge,
        start: 28,
        end: 28,
        minWidth: 96,
        type: lightTheme.typography.headlineSmall,
      },
    ] as const)(
      'gives an extended FAB at $size a height of $height dp',
      ({ size, height, corner, start, end, minWidth, type }) => {
        renderWithTheme(<FAB icon="star" label="Compose" size={size} />)
        expect(box('Compose')).toMatchObject({
          height,
          borderRadius: corner,
          minWidth,
          paddingStart: start,
          paddingEnd: end,
        })
        expect(
          StyleSheet.flatten(screen.getByText('Compose').props.style),
        ).toMatchObject({
          fontSize: type.fontSize,
          lineHeight: type.lineHeight,
        })
      },
    )
  })

  describe('expanded', () => {
    const ui = (expanded?: boolean) => (
      <FAB icon="plus" label="Compose" expanded={expanded} />
    )
    const container = () =>
      StyleSheet.flatten(screen.getByLabelText('Compose').props.style)
    const layOut = (node: ReturnType<typeof screen.getByText>, width: number) =>
      fireEvent(node, 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width, height: 20 } },
      })
    // The first view above the label that clips: the label slot, or none.
    const labelClip = () => {
      let node = screen.getByText('Compose').parent
      while (node) {
        const style = StyleSheet.flatten(node.props.style)
        if (typeof node.type === 'string' && style?.overflow === 'hidden') {
          return style
        }
        node = node.parent
      }
      return undefined
    }

    it('keeps the plain extended layout while expanded', () => {
      renderSettled(ui())
      expect(container()).toMatchObject({
        minWidth: 80,
        paddingStart: 16,
        paddingEnd: 20,
      })
      expect(labelClip()).toBeUndefined()
    })

    it('collapses to the 56dp FAB and keeps the label as the name', () => {
      renderSettled(ui(false))
      expect(container()).toMatchObject({
        minWidth: 56,
        paddingHorizontal: 16,
      })
      expect(labelClip()).toMatchObject({ width: 0, opacity: 0 })
      expect(screen.getByRole('button').props.accessibilityLabel).toBe(
        'Compose',
      )
    })

    // The slot holds the gap, the label and the rest of the label-side
    // padding: 12 + 60 + 4 at baseline, 12 + 60 at medium, 16 + 60 at large.
    it.each([
      { size: 'baseline', open: 76 },
      { size: 'medium', open: 72 },
      { size: 'large', open: 76 },
    ] as const)(
      'starts the collapse at $size from the measured open width',
      ({ size, open }) => {
        const sized = (expanded: boolean) => (
          <FAB icon="plus" label="Compose" size={size} expanded={expanded} />
        )
        const { rerender } = renderWithTheme(sized(true))
        layOut(screen.getByText('Compose'), 60)
        // The commit pass still reads the open progress, so the clip starts
        // at the open width and the FAB doesn't jump.
        rerender(sized(false))
        expect(labelClip()?.width).toBe(open)
        rerender(sized(false))
        expect(labelClip()?.width).toBe(0)
      },
    )

    it.each([
      { size: 'medium', side: 80, padding: 26 },
      { size: 'large', side: 96, padding: 28 },
    ] as const)(
      'collapses a $size extended FAB to the $side dp FAB',
      ({ size, side, padding }) => {
        renderSettled(
          <FAB icon="plus" label="Compose" size={size} expanded={false} />,
        )
        expect(container()).toMatchObject({
          height: side,
          minWidth: side,
          paddingHorizontal: padding,
        })
      },
    )

    it('goes back to the plain layout once it is fully open', () => {
      const { rerender } = renderSettled(ui(false))
      rerender(ui(true))
      expect(labelClip()).toBeUndefined()
      expect(container().minWidth).toBe(80)
    })

    it('ignores expanded on an icon FAB', () => {
      renderSettled(
        <FAB icon="plus" accessibilityLabel="Add" expanded={false} />,
      )
      expect(
        StyleSheet.flatten(screen.getByLabelText('Add').props.style),
      ).toMatchObject({ width: 56, height: 56 })
    })
  })

  describe('touch target', () => {
    it('applies a 4dp hitSlop on small FABs to meet the 48dp minimum', () => {
      renderWithTheme(<FAB icon="plus" size="small" accessibilityLabel="Add" />)
      expect(screen.getByRole('button').props.hitSlop).toBe(4)
    })

    it('does not apply a hitSlop on baseline or large FABs', () => {
      renderWithTheme(
        <FAB icon="plus" size="baseline" accessibilityLabel="Add" />,
      )
      expect(screen.getByRole('button').props.hitSlop).toBeUndefined()
    })

    it('lets the consumer override the default hitSlop', () => {
      renderWithTheme(
        <FAB icon="plus" size="small" accessibilityLabel="Add" hitSlop={12} />,
      )
      expect(screen.getByRole('button').props.hitSlop).toBe(12)
    })
  })

  describe('icon sources', () => {
    it('accepts a pre-rendered ReactElement as icon', () => {
      renderWithTheme(
        <FAB
          icon={<Text testID="custom-icon">★</Text>}
          accessibilityLabel="Star"
        />,
      )
      expect(
        screen.getByTestId('custom-icon', { includeHiddenElements: true }),
      ).toBeTruthy()
    })

    it('routes string icon names through the iconResolver when provided', () => {
      const iconResolver = jest.fn((name: string) => (
        <Text testID="resolved">{`resolved:${name}`}</Text>
      ))
      renderWithTheme(<FAB icon="plus" accessibilityLabel="Add" />, {
        iconResolver,
      })
      expect(iconResolver).toHaveBeenCalledWith(
        'plus',
        expect.objectContaining({ size: 24 }),
      )
      expect(
        screen.getByTestId('resolved', { includeHiddenElements: true }).props
          .children,
      ).toBe('resolved:plus')
    })

    it('uses 36px icon size for the large size', () => {
      const renderFn = jest.fn(({ size, color }) => (
        <Text testID="fn-icon">{`${size}:${color}`}</Text>
      ))
      renderWithTheme(
        <FAB
          icon={renderFn}
          accessibilityLabel="Add"
          size="large"
          contentColor="#123456"
        />,
      )
      expect(renderFn).toHaveBeenCalledWith({ size: 36, color: '#123456' })
    })
  })
})
