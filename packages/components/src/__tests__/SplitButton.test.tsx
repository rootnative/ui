import { lightTheme } from '@rootnative/core'
import { renderSettled, renderWithTheme } from '@rootnative/utils/test'
import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet, Text, type ViewStyle } from 'react-native'
import { SplitButton } from '../split-button'
import type { SplitButtonSize, SplitButtonVariant } from '../split-button'

type Style = ViewStyle & Record<string, unknown>

function flat(style: unknown): Style {
  return (StyleSheet.flatten(style as ViewStyle) ?? {}) as Style
}

/** A trailing icon that prints the size and the color it receives. */
const probeIcon = ({ size, color }: { size: number; color: string }) => (
  <Text testID="probe-icon">{`${size}:${color}`}</Text>
)
const probe = () =>
  screen.getByTestId('probe-icon', { includeHiddenElements: true }).props
    .children as string

const leading = () => screen.getByRole('button', { name: 'Save' })
const trailing = () => screen.getByRole('button', { name: 'More options' })

interface JsonNode {
  props?: { style?: unknown }
  children?: (JsonNode | string)[] | null
}

function allStyles(node: unknown): Style[] {
  if (!node || typeof node === 'string') return []
  if (Array.isArray(node)) return node.flatMap(allStyles)
  const { props, children } = node as JsonNode
  const own = props?.style ? [flat(props.style)] : []
  return [...own, ...(children ?? []).flatMap(allStyles)]
}

function shadowed(): Style[] {
  return allStyles(screen.toJSON()).filter(
    (style) => ((style.shadowOpacity as number) ?? 0) > 0,
  )
}

describe('SplitButton', () => {
  it('renders the label and two buttons', () => {
    renderWithTheme(
      <SplitButton trailingAccessibilityLabel="More options">Save</SplitButton>,
    )
    expect(screen.getByText('Save')).toBeTruthy()
    expect(screen.getAllByRole('button')).toHaveLength(2)
    expect(
      screen.getByText('chevron-down', { includeHiddenElements: true }),
    ).toBeTruthy()
  })

  it('sends a press on the leading button to onPress only', () => {
    const onPress = jest.fn()
    const onExpandedChange = jest.fn()
    renderWithTheme(
      <SplitButton
        onPress={onPress}
        onExpandedChange={onExpandedChange}
        trailingAccessibilityLabel="More options"
      >
        Save
      </SplitButton>,
    )
    fireEvent.press(leading())
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onExpandedChange).not.toHaveBeenCalled()
  })

  it('sends a press on the trailing button to onExpandedChange only', () => {
    const onPress = jest.fn()
    const onExpandedChange = jest.fn()
    renderWithTheme(
      <SplitButton
        onPress={onPress}
        expanded={false}
        onExpandedChange={onExpandedChange}
        trailingAccessibilityLabel="More options"
      >
        Save
      </SplitButton>,
    )
    fireEvent.press(trailing())
    expect(onExpandedChange).toHaveBeenCalledWith(true)
    expect(onPress).not.toHaveBeenCalled()
  })

  it('stays at the controlled value until the parent changes it', () => {
    const onExpandedChange = jest.fn()
    renderWithTheme(
      <SplitButton
        expanded
        onExpandedChange={onExpandedChange}
        trailingAccessibilityLabel="More options"
      >
        Save
      </SplitButton>,
    )
    fireEvent.press(trailing())
    expect(onExpandedChange).toHaveBeenCalledWith(false)
    expect(trailing().props.accessibilityState?.expanded).toBe(true)
  })

  it('flips its own state when it is not controlled', () => {
    const onExpandedChange = jest.fn()
    renderWithTheme(
      <SplitButton
        onExpandedChange={onExpandedChange}
        trailingAccessibilityLabel="More options"
      >
        Save
      </SplitButton>,
    )
    expect(trailing().props.accessibilityState?.expanded).toBe(false)
    fireEvent.press(trailing())
    expect(trailing().props.accessibilityState?.expanded).toBe(true)
    fireEvent.press(trailing())
    expect(trailing().props.accessibilityState?.expanded).toBe(false)
    expect(onExpandedChange.mock.calls).toEqual([[true], [false]])
  })

  it('starts expanded with defaultExpanded', () => {
    renderWithTheme(
      <SplitButton defaultExpanded trailingAccessibilityLabel="More options">
        Save
      </SplitButton>,
    )
    expect(trailing().props.accessibilityState?.expanded).toBe(true)
  })

  it('gives the expanded state to the trailing button only', () => {
    renderWithTheme(
      <SplitButton expanded trailingAccessibilityLabel="More options">
        Save
      </SplitButton>,
    )
    expect(leading().props.accessibilityState?.expanded).toBeUndefined()
  })

  it('takes no press on each button when disabled', () => {
    const onPress = jest.fn()
    const onExpandedChange = jest.fn()
    renderWithTheme(
      <SplitButton
        disabled
        onPress={onPress}
        onExpandedChange={onExpandedChange}
        trailingAccessibilityLabel="More options"
      >
        Save
      </SplitButton>,
    )
    fireEvent.press(leading())
    fireEvent.press(trailing())
    expect(onPress).not.toHaveBeenCalled()
    expect(onExpandedChange).not.toHaveBeenCalled()
    expect(leading().props.accessibilityState?.disabled).toBe(true)
    expect(trailing().props.accessibilityState?.disabled).toBe(true)
  })

  it('labels an icon-only leading button with accessibilityLabel', () => {
    renderWithTheme(
      <SplitButton
        leadingIcon="pencil"
        accessibilityLabel="Save"
        trailingAccessibilityLabel="More options"
      />,
    )
    expect(leading()).toBeTruthy()
    const icon = screen.getByText('pencil', { includeHiddenElements: true })
    expect(flat(icon.parent?.parent?.props.style).marginEnd).toBeUndefined()
  })

  it('puts the rest props and the style on the row', () => {
    renderWithTheme(
      <SplitButton
        testID="split"
        nativeID="probe"
        style={{ marginTop: 13 }}
        trailingAccessibilityLabel="More options"
      >
        Save
      </SplitButton>,
    )
    const root = screen.getByTestId('split')
    expect(root).toBe(screen.root)
    expect(root.props.nativeID).toBe('probe')
    expect(flat(root.props.style)).toMatchObject({
      flexDirection: 'row',
      gap: 2,
      marginTop: 13,
    })
  })
})

describe('SplitButton geometry', () => {
  const SIZES: {
    size: SplitButtonSize
    height: number
    leading: [number, number]
    trailing: number
    icon: number
    inner: number
  }[] = [
    {
      size: 'extraSmall',
      height: 32,
      leading: [12, 10],
      trailing: 13,
      icon: 22,
      inner: 4,
    },
    {
      size: 'small',
      height: 40,
      leading: [16, 12],
      trailing: 13,
      icon: 22,
      inner: 4,
    },
    {
      size: 'medium',
      height: 56,
      leading: [24, 24],
      trailing: 15,
      icon: 26,
      inner: 4,
    },
    {
      size: 'large',
      height: 96,
      leading: [48, 48],
      trailing: 29,
      icon: 38,
      inner: 8,
    },
    {
      size: 'extraLarge',
      height: 136,
      leading: [64, 64],
      trailing: 43,
      icon: 50,
      inner: 12,
    },
  ]

  it.each(SIZES)(
    '$size takes its tokens',
    ({ size, height, leading: pad, trailing: trailingPad, icon, inner }) => {
      renderWithTheme(
        <SplitButton
          size={size}
          trailingIcon={probeIcon}
          trailingAccessibilityLabel="More options"
        >
          Save
        </SplitButton>,
      )
      const pill = height / 2
      expect(flat(leading().props.style)).toMatchObject({
        minHeight: height,
        minWidth: 48,
        paddingStart: pad[0],
        paddingEnd: pad[1],
        borderTopStartRadius: pill,
        borderBottomStartRadius: pill,
        borderTopEndRadius: inner,
        borderBottomEndRadius: inner,
      })
      expect(flat(trailing().props.style)).toMatchObject({
        minHeight: height,
        minWidth: 48,
        paddingStart: trailingPad,
        paddingEnd: trailingPad,
        borderTopStartRadius: inner,
        borderBottomStartRadius: inner,
        borderTopEndRadius: pill,
        borderBottomEndRadius: pill,
      })
      expect(probe().split(':')[0]).toBe(String(icon))
    },
  )

  it('makes an expanded trailing button fully round', () => {
    renderWithTheme(
      <SplitButton expanded trailingAccessibilityLabel="More options">
        Save
      </SplitButton>,
    )
    expect(flat(trailing().props.style)).toMatchObject({
      borderTopStartRadius: 20,
      borderBottomStartRadius: 20,
      borderTopEndRadius: 20,
      borderBottomEndRadius: 20,
    })
    expect(flat(leading().props.style).borderTopEndRadius).toBe(4)
  })

  it('draws the outline inside the token box', () => {
    renderWithTheme(
      <SplitButton
        variant="outlined"
        size="large"
        trailingAccessibilityLabel="More options"
      >
        Save
      </SplitButton>,
    )
    expect(flat(leading().props.style)).toMatchObject({
      borderWidth: 2,
      borderColor: lightTheme.colors.outlineVariant,
      paddingStart: 46,
      paddingEnd: 46,
    })
    expect(flat(trailing().props.style)).toMatchObject({
      borderWidth: 2,
      paddingStart: 27,
      paddingEnd: 27,
    })
  })

  it('needs no vertical slop at 48 and adds 8 at extraSmall', () => {
    renderWithTheme(
      <SplitButton size="extraSmall" trailingAccessibilityLabel="More options">
        Save
      </SplitButton>,
    )
    const slop = { top: 8, bottom: 8, left: 0, right: 0 }
    expect(leading().props.hitSlop).toEqual(slop)
    expect(trailing().props.hitSlop).toEqual(slop)
  })
})

describe('SplitButton colors', () => {
  const VARIANTS: {
    variant: SplitButtonVariant
    container: string
    content: string
  }[] = [
    {
      variant: 'filled',
      container: lightTheme.colors.primary,
      content: lightTheme.colors.onPrimary,
    },
    {
      variant: 'tonal',
      container: lightTheme.colors.secondaryContainer,
      content: lightTheme.colors.onSecondaryContainer,
    },
    {
      variant: 'elevated',
      container: lightTheme.colors.surfaceContainerLow,
      content: lightTheme.colors.primary,
    },
    {
      variant: 'outlined',
      container: 'transparent',
      content: lightTheme.colors.onSurfaceVariant,
    },
  ]

  it.each(VARIANTS)(
    '$variant takes the Button colors on both buttons',
    ({ variant, container, content }) => {
      renderSettled(
        <SplitButton
          variant={variant}
          trailingIcon={probeIcon}
          trailingAccessibilityLabel="More options"
        >
          Save
        </SplitButton>,
      )
      expect(flat(leading().props.style).backgroundColor).toBe(container)
      expect(flat(trailing().props.style).backgroundColor).toBe(container)
      expect(flat(screen.getByText('Save').props.style).color).toBe(content)
      expect(probe().split(':')[1]).toBe(content)
    },
  )

  it('applies containerColor and contentColor to both buttons', () => {
    renderSettled(
      <SplitButton
        containerColor="#102030"
        contentColor="#F0E0D0"
        trailingAccessibilityLabel="More options"
      >
        Save
      </SplitButton>,
    )
    expect(flat(leading().props.style).backgroundColor).toBe('#102030')
    expect(flat(trailing().props.style).backgroundColor).toBe('#102030')
    expect(flat(screen.getByText('Save').props.style).color).toBe('#F0E0D0')
  })
})

describe('SplitButton elevation', () => {
  it('paints one level-1 shadow behind each elevated button, not clipped', () => {
    renderWithTheme(
      <SplitButton variant="elevated" trailingAccessibilityLabel="More options">
        Save
      </SplitButton>,
    )
    const layers = shadowed()
    expect(layers).toHaveLength(2)
    for (const layer of layers) {
      expect(layer.overflow).not.toBe('hidden')
      expect(layer.boxShadow).toBeUndefined()
      expect(layer).toMatchObject({
        shadowOpacity: lightTheme.elevation.level1.shadowOpacity,
        shadowRadius: lightTheme.elevation.level1.shadowRadius,
        elevation: lightTheme.elevation.level1.elevation,
      })
    }
  })

  it('raises only the hovered filled button to level 1', () => {
    const { flush } = renderSettled(
      <SplitButton trailingAccessibilityLabel="More options">Save</SplitButton>,
    )
    expect(shadowed()).toHaveLength(0)
    fireEvent(trailing(), 'hoverIn')
    flush()
    expect(shadowed()).toHaveLength(1)
  })

  it('keeps an outlined split button flat on hover', () => {
    const { flush } = renderSettled(
      <SplitButton variant="outlined" trailingAccessibilityLabel="More options">
        Save
      </SplitButton>,
    )
    fireEvent(leading(), 'hoverIn')
    flush()
    expect(shadowed()).toHaveLength(0)
  })
})
