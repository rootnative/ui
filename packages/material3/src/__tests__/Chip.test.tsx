import { applyRoundness, lightTheme } from '@rootnative/core/material'
import { renderWithTheme } from '@rootnative/utils/test'
import { screen, fireEvent } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import { Chip } from '../chip/Chip'

describe('Chip', () => {
  it('renders the label text', () => {
    renderWithTheme(<Chip>Tag</Chip>)
    expect(screen.getByText('Tag')).toBeTruthy()
  })

  it('keeps the label on one line, and lets it shrink in a narrow parent', () => {
    renderWithTheme(<Chip>Ada Lovelace, Charles Babbage, Mary Somerville</Chip>)
    const label = screen.getByText(/Ada Lovelace/)
    expect(label.props.numberOfLines).toBe(1)
    expect(StyleSheet.flatten(label.props.style).flexShrink).toBe(1)
  })

  it('has the button accessibility role when it has an action', () => {
    renderWithTheme(<Chip onPress={jest.fn()}>Action</Chip>)
    expect(screen.getByRole('button')).toBeTruthy()
  })

  it('calls onPress when pressed', () => {
    const onPress = jest.fn()
    renderWithTheme(<Chip onPress={onPress}>Tap</Chip>)
    fireEvent.press(screen.getByRole('button'))
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn()
    renderWithTheme(
      <Chip onPress={onPress} disabled>
        Tap
      </Chip>,
    )
    fireEvent.press(screen.getByRole('button'))
    expect(onPress).not.toHaveBeenCalled()
  })

  describe('leading icon', () => {
    it('renders a custom leading icon', () => {
      renderWithTheme(<Chip leadingIcon="star">Starred</Chip>)
      expect(
        screen.getByText('star', { includeHiddenElements: true }),
      ).toBeTruthy()
    })

    it('shows checkmark when filter variant is selected', () => {
      renderWithTheme(
        <Chip variant="filter" selected>
          Active
        </Chip>,
      )
      expect(
        screen.getByText('check', { includeHiddenElements: true }),
      ).toBeTruthy()
    })

    it('shows custom leadingIcon instead of checkmark on selected filter', () => {
      renderWithTheme(
        <Chip variant="filter" selected leadingIcon="heart">
          Liked
        </Chip>,
      )
      expect(
        screen.getByText('heart', { includeHiddenElements: true }),
      ).toBeTruthy()
      expect(
        screen.queryByText('check', { includeHiddenElements: true }),
      ).toBeNull()
    })

    it('renders avatar for input variant', () => {
      renderWithTheme(
        <Chip variant="input" avatar={<Text>AV</Text>}>
          User
        </Chip>,
      )
      expect(screen.getByText('AV')).toBeTruthy()
    })
  })

  describe('close icon', () => {
    it('renders close icon for input variant when onClose is provided', () => {
      renderWithTheme(
        <Chip variant="input" onClose={jest.fn()}>
          Tag
        </Chip>,
      )
      expect(
        screen.getByText('close', { includeHiddenElements: true }),
      ).toBeTruthy()
    })

    it('calls onClose when close icon is pressed', () => {
      const onClose = jest.fn()
      renderWithTheme(
        <Chip variant="input" onClose={onClose}>
          Tag
        </Chip>,
      )
      fireEvent.press(screen.getByLabelText('Remove Tag'))
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('does not call onClose while the chip is disabled', () => {
      const onClose = jest.fn()
      renderWithTheme(
        <Chip variant="input" onClose={onClose} disabled>
          Tag
        </Chip>,
      )
      fireEvent.press(screen.getByLabelText('Remove Tag'))
      expect(onClose).not.toHaveBeenCalled()
    })

    it('composes the chip label into the close button name by default', () => {
      // The close button is a second a11y target inside one visual control, so
      // a bare "Remove" would not say which chip a screen-reader user is on.
      renderWithTheme(
        <>
          <Chip variant="input" onClose={jest.fn()}>
            Salmon
          </Chip>
          <Chip variant="input" onClose={jest.fn()}>
            Tuna
          </Chip>
        </>,
      )
      expect(screen.getByLabelText('Remove Salmon')).toBeTruthy()
      expect(screen.getByLabelText('Remove Tuna')).toBeTruthy()
    })

    // The type takes one string, but an app in JavaScript can write
    // `Table {number}`, which compiles to an array of parts.
    it.each([
      ['parts', ['Table ', 4], 'Remove Table 4'],
      ['an element', <Text key="label">Tag</Text>, 'Remove'],
    ])('names the close button when the label is %s', (_, label, name) => {
      renderWithTheme(
        <Chip variant="input" onClose={jest.fn()}>
          {label as unknown as string}
        </Chip>,
      )

      expect(screen.getByLabelText(name)).toBeTruthy()
    })

    it('lets closeAccessibilityLabel override the composed default', () => {
      // Word order does not survive translation, so the default is only a
      // default — a localized app supplies the whole string.
      renderWithTheme(
        <Chip
          variant="input"
          onClose={jest.fn()}
          closeAccessibilityLabel="Salmon entfernen"
        >
          Salmon
        </Chip>,
      )
      expect(screen.getByLabelText('Salmon entfernen')).toBeTruthy()
      expect(screen.queryByLabelText('Remove Salmon')).toBeNull()
    })

    it('exposes the close target as a sibling of the chip pressable, not a child', () => {
      // Nesting would render <button> inside <button> on web (invalid DOM).
      renderWithTheme(
        <Chip variant="input" onPress={jest.fn()} onClose={jest.fn()}>
          Tag
        </Chip>,
      )
      const chip = screen.getByRole('button', { name: 'Tag' })
      const close = screen.getByLabelText('Remove Tag')
      const isDescendant = (
        node: { parent: unknown } | null,
        ancestor: unknown,
      ): boolean => {
        let current = node?.parent as { parent: unknown } | null | undefined
        while (current) {
          if (current === ancestor) return true
          current = current.parent as { parent: unknown } | null | undefined
        }
        return false
      }
      expect(isDescendant(close, chip)).toBe(false)
    })

    it('renders close icon for filter variant only when selected', () => {
      const { rerender } = renderWithTheme(
        <Chip variant="filter" onClose={jest.fn()}>
          Filter
        </Chip>,
      )
      expect(
        screen.queryByText('close', { includeHiddenElements: true }),
      ).toBeNull()

      rerender(
        <Chip variant="filter" selected onClose={jest.fn()}>
          Filter
        </Chip>,
      )
      expect(
        screen.getByText('close', { includeHiddenElements: true }),
      ).toBeTruthy()
    })
  })

  describe('container colors', () => {
    it('flat chips have a transparent container with a 1dp outline', () => {
      renderWithTheme(<Chip onPress={jest.fn()}>Flat</Chip>)
      const chip = screen.getByRole('button')
      const flatStyle = StyleSheet.flatten(chip.props.style)
      expect(flatStyle.backgroundColor).toBe('transparent')
      expect(flatStyle.borderWidth).toBe(1)
      expect(flatStyle.borderColor).toBe(lightTheme.colors.outlineVariant)
    })

    it.each([
      ['assist', () => <Chip testID="chip">Flat</Chip>],
      [
        'filter',
        () => (
          <Chip variant="filter" testID="chip">
            Flat
          </Chip>
        ),
      ],
      [
        'input',
        () => (
          <Chip variant="input" testID="chip">
            Flat
          </Chip>
        ),
      ],
      [
        'suggestion',
        () => (
          <Chip variant="suggestion" testID="chip">
            Flat
          </Chip>
        ),
      ],
    ])('a flat %s chip draws its outline in outlineVariant', (_variant, ui) => {
      renderWithTheme(ui())
      const flatStyle = StyleSheet.flatten(
        screen.getByTestId('chip').props.style,
      )
      expect(flatStyle.borderWidth).toBe(1)
      expect(flatStyle.borderColor).toBe(lightTheme.colors.outlineVariant)
    })

    it('disabled flat chips stay transparent with a 12% onSurface outline', () => {
      renderWithTheme(
        <Chip onPress={jest.fn()} disabled>
          Flat disabled
        </Chip>,
      )
      const chip = screen.getByRole('button')
      const flatStyle = StyleSheet.flatten(chip.props.style)
      expect(flatStyle.backgroundColor).toBe('transparent')
      expect(flatStyle.borderColor).toBe('rgba(29, 27, 32, 0.12)')
    })

    it('disabled elevated chips get the 12% onSurface container fill', () => {
      renderWithTheme(
        <Chip elevated onPress={jest.fn()} disabled>
          Elevated disabled
        </Chip>,
      )
      const chip = screen.getByRole('button')
      const flatStyle = StyleSheet.flatten(chip.props.style)
      expect(flatStyle.backgroundColor).toBe('rgba(29, 27, 32, 0.12)')
    })

    it('disabled selected filter chips get the 12% onSurface container fill', () => {
      renderWithTheme(
        <Chip variant="filter" selected disabled>
          Selected disabled
        </Chip>,
      )
      const chip = screen.getByRole('button')
      const flatStyle = StyleSheet.flatten(chip.props.style)
      expect(flatStyle.backgroundColor).toBe('rgba(29, 27, 32, 0.12)')
    })
  })

  describe('shape', () => {
    it('a selected filter chip rests as a pill on the default theme', () => {
      renderWithTheme(
        <Chip variant="filter" selected>
          Pill
        </Chip>,
      )
      const flatStyle = StyleSheet.flatten(
        screen.getByRole('button').props.style,
      )
      expect(flatStyle.borderRadius).toBe(16)
    })

    it('a selected filter chip stays square under roundness 0', () => {
      // The pill is read from `cornerLarge`, which `applyRoundness` scales,
      // not from the `cornerFull` sentinel, which it never does. A flat theme
      // must be able to say "selected is still square".
      const theme = { ...lightTheme, shape: applyRoundness(0) }
      renderWithTheme(
        <Chip variant="filter" selected>
          Square
        </Chip>,
        { theme },
      )
      const flatStyle = StyleSheet.flatten(
        screen.getByRole('button').props.style,
      )
      expect(flatStyle.borderRadius).toBe(0)
    })
  })

  describe('leading icon color', () => {
    const renderFnIcon = () =>
      jest.fn(({ size, color }) => (
        <Text testID="fn-icon">{`${size}:${color}`}</Text>
      ))

    it('assist chip icon is primary when enabled', () => {
      const renderFn = renderFnIcon()
      renderWithTheme(<Chip leadingIcon={renderFn}>Assist</Chip>)
      expect(renderFn).toHaveBeenCalledWith(
        expect.objectContaining({ color: lightTheme.colors.primary }),
      )
    })

    it('suggestion chip icon is primary when enabled', () => {
      const renderFn = renderFnIcon()
      renderWithTheme(
        <Chip variant="suggestion" leadingIcon={renderFn}>
          Suggest
        </Chip>,
      )
      expect(renderFn).toHaveBeenCalledWith(
        expect.objectContaining({ color: lightTheme.colors.primary }),
      )
    })

    it('input chip icon stays onSurfaceVariant', () => {
      const renderFn = renderFnIcon()
      renderWithTheme(
        <Chip variant="input" leadingIcon={renderFn}>
          Input
        </Chip>,
      )
      expect(renderFn).toHaveBeenCalledWith(
        expect.objectContaining({ color: lightTheme.colors.onSurfaceVariant }),
      )
    })

    it('unselected filter chip icon stays onSurfaceVariant', () => {
      const renderFn = renderFnIcon()
      renderWithTheme(
        <Chip variant="filter" leadingIcon={renderFn}>
          Filter
        </Chip>,
      )
      expect(renderFn).toHaveBeenCalledWith(
        expect.objectContaining({ color: lightTheme.colors.onSurfaceVariant }),
      )
    })

    it('selected filter chip icon uses onSecondaryContainer', () => {
      const renderFn = renderFnIcon()
      renderWithTheme(
        <Chip variant="filter" selected leadingIcon={renderFn}>
          Filter
        </Chip>,
      )
      expect(renderFn).toHaveBeenCalledWith(
        expect.objectContaining({
          color: lightTheme.colors.onSecondaryContainer,
        }),
      )
    })

    it('disabled chip icon uses 38% onSurface', () => {
      const renderFn = renderFnIcon()
      renderWithTheme(
        <Chip leadingIcon={renderFn} disabled>
          Disabled
        </Chip>,
      )
      expect(renderFn).toHaveBeenCalledWith(
        expect.objectContaining({ color: 'rgba(29, 27, 32, 0.38)' }),
      )
    })

    it('contentColor overrides the variant icon color', () => {
      const renderFn = renderFnIcon()
      renderWithTheme(
        <Chip leadingIcon={renderFn} contentColor="#123456">
          Custom
        </Chip>,
      )
      expect(renderFn).toHaveBeenCalledWith(
        expect.objectContaining({ color: '#123456' }),
      )
    })
  })

  describe('overrides', () => {
    it('applies containerColor to the container background', () => {
      renderWithTheme(
        <Chip containerColor="#FF0000" onPress={jest.fn()}>
          Custom
        </Chip>,
      )
      const chip = screen.getByRole('button')
      const flatStyle = StyleSheet.flatten(chip.props.style)
      expect(flatStyle.backgroundColor).toBe('#FF0000')
    })

    it('applies contentColor to the label text', () => {
      renderWithTheme(<Chip contentColor="#00FF00">Custom</Chip>)
      const label = screen.getByText('Custom')
      const flatStyle = StyleSheet.flatten(label.props.style)
      expect(flatStyle.color).toBe('#00FF00')
    })

    it('applies labelStyle to the label text', () => {
      renderWithTheme(<Chip labelStyle={{ fontWeight: '900' }}>Styled</Chip>)
      const label = screen.getByText('Styled')
      const flatStyle = StyleSheet.flatten(label.props.style)
      expect(flatStyle.fontWeight).toBe('900')
    })

    it('contentColor does not get overridden by labelStyle without color', () => {
      renderWithTheme(
        <Chip contentColor="#00FF00" labelStyle={{ fontSize: 20 }}>
          Both
        </Chip>,
      )
      const label = screen.getByText('Both')
      const flatStyle = StyleSheet.flatten(label.props.style)
      expect(flatStyle.color).toBe('#00FF00')
      expect(flatStyle.fontSize).toBe(20)
    })
  })

  describe('icon sources', () => {
    it('accepts a pre-rendered ReactElement as leadingIcon', () => {
      renderWithTheme(
        <Chip leadingIcon={<Text testID="lucide-icon">★</Text>}>Star</Chip>,
      )
      expect(
        screen.getByTestId('lucide-icon', { includeHiddenElements: true }),
      ).toBeTruthy()
    })

    it('invokes a render-function leadingIcon with size and color', () => {
      const renderFn = jest.fn(({ size, color }) => (
        <Text testID="fn-icon">{`${size}:${color}`}</Text>
      ))
      renderWithTheme(
        <Chip leadingIcon={renderFn} iconSize={20} contentColor="#123456">
          Fn
        </Chip>,
      )
      expect(renderFn).toHaveBeenCalledWith({ size: 20, color: '#123456' })
    })

    it('routes string icon names through iconResolver', () => {
      const iconResolver = jest.fn((name: string) => (
        <Text testID={`resolved-${name}`}>{`r:${name}`}</Text>
      ))
      renderWithTheme(<Chip leadingIcon="star">Star</Chip>, { iconResolver })
      expect(iconResolver).toHaveBeenCalledWith(
        'star',
        expect.objectContaining({ size: 18 }),
      )
    })

    it('routes the internal check icon through iconResolver on selected filter', () => {
      const iconResolver = jest.fn((name: string) => (
        <Text testID={`resolved-${name}`}>{`r:${name}`}</Text>
      ))
      renderWithTheme(
        <Chip variant="filter" selected>
          Active
        </Chip>,
        { iconResolver },
      )
      expect(iconResolver).toHaveBeenCalledWith(
        'check',
        expect.objectContaining({ size: 18 }),
      )
    })

    it('routes the internal close icon through iconResolver', () => {
      const iconResolver = jest.fn((name: string) => (
        <Text testID={`resolved-${name}`}>{`r:${name}`}</Text>
      ))
      renderWithTheme(
        <Chip variant="input" onClose={jest.fn()}>
          Tag
        </Chip>,
        { iconResolver },
      )
      expect(iconResolver).toHaveBeenCalledWith(
        'close',
        expect.objectContaining({ size: 18 }),
      )
    })
  })

  describe('filter selection', () => {
    it('flips its own state and reports it when uncontrolled', () => {
      const onSelectedChange = jest.fn()
      const onPress = jest.fn()
      renderWithTheme(
        <Chip
          variant="filter"
          defaultSelected={false}
          onSelectedChange={onSelectedChange}
          onPress={onPress}
        >
          Drama
        </Chip>,
      )
      const chip = screen.getByRole('button')
      expect(chip.props.accessibilityState).toEqual(
        expect.objectContaining({ selected: false }),
      )

      fireEvent.press(chip)
      expect(onSelectedChange).toHaveBeenCalledWith(true)
      expect(onPress).toHaveBeenCalledTimes(1)
      expect(screen.getByRole('button').props.accessibilityState).toEqual(
        expect.objectContaining({ selected: true }),
      )
    })

    it('reports but does not flip when controlled', () => {
      const onSelectedChange = jest.fn()
      renderWithTheme(
        <Chip
          variant="filter"
          selected={false}
          onSelectedChange={onSelectedChange}
        >
          Drama
        </Chip>,
      )
      fireEvent.press(screen.getByRole('button'))
      expect(onSelectedChange).toHaveBeenCalledWith(true)
      expect(screen.getByRole('button').props.accessibilityState).toEqual(
        expect.objectContaining({ selected: false }),
      )
    })
  })

  describe('accessibility', () => {
    it('reports selected state for filter variant', () => {
      renderWithTheme(
        <Chip variant="filter" selected>
          On
        </Chip>,
      )
      const chip = screen.getByRole('button')
      expect(chip.props.accessibilityState).toEqual(
        expect.objectContaining({ selected: true }),
      )
    })

    it('reports unselected state for filter variant', () => {
      renderWithTheme(<Chip variant="filter">Off</Chip>)
      const chip = screen.getByRole('button')
      expect(chip.props.accessibilityState).toEqual(
        expect.objectContaining({ selected: false }),
      )
    })

    it('reports disabled state', () => {
      renderWithTheme(
        <Chip onPress={jest.fn()} disabled>
          Disabled
        </Chip>,
      )
      const chip = screen.getByRole('button')
      expect(chip.props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true }),
      )
    })
  })

  // A chip with nothing to do was a focusable button that did nothing: a dead
  // tab stop for a keyboard user, and a "button" for a screen reader.
  describe('a chip with no action', () => {
    it.each([
      ['assist', () => <Chip>Tag</Chip>],
      ['suggestion', () => <Chip variant="suggestion">Tag</Chip>],
      ['input', () => <Chip variant="input">Tag</Chip>],
    ])('an %s chip with no onPress is a label, not a button', (_, ui) => {
      renderWithTheme(ui())
      expect(screen.getByText('Tag')).toBeTruthy()
      expect(screen.queryByRole('button')).toBeNull()
    })

    it('a filter chip with no onPress stays a button, because a press toggles it', () => {
      renderWithTheme(<Chip variant="filter">Tag</Chip>)
      expect(screen.getByRole('button', { name: 'Tag' })).toBeTruthy()
    })

    it('onLongPress alone makes the chip a button', () => {
      renderWithTheme(<Chip onLongPress={jest.fn()}>Tag</Chip>)
      expect(screen.getByRole('button', { name: 'Tag' })).toBeTruthy()
    })

    it('an input chip keeps its close button', () => {
      const onClose = jest.fn()
      renderWithTheme(
        <Chip variant="input" onClose={onClose}>
          Tag
        </Chip>,
      )
      expect(screen.getAllByRole('button')).toHaveLength(1)
      fireEvent.press(screen.getByLabelText('Remove Tag'))
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('keeps the flat container: transparent with a 1dp outline', () => {
      renderWithTheme(<Chip testID="chip">Tag</Chip>)
      const flatStyle = StyleSheet.flatten(
        screen.getByTestId('chip').props.style,
      )
      expect(flatStyle.backgroundColor).toBe('transparent')
      expect(flatStyle.borderWidth).toBe(1)
      expect(flatStyle.borderColor).toBe(lightTheme.colors.outlineVariant)
    })

    it('keeps the containerColor override', () => {
      renderWithTheme(
        <Chip testID="chip" containerColor="#FF0000">
          Tag
        </Chip>,
      )
      const flatStyle = StyleSheet.flatten(
        screen.getByTestId('chip').props.style,
      )
      expect(flatStyle.backgroundColor).toBe('#FF0000')
    })
  })
})
