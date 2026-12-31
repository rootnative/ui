import { lightTheme } from '@rootnative/core/material'
import { blendColor } from '@rootnative/utils'
import { renderSettled, renderWithTheme } from '@rootnative/utils/test'
import { fireEvent, screen } from '@testing-library/react-native'
import { useEffect } from 'react'
import type { ReactElement } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import type { ViewStyle } from 'react-native'
import { Divider } from '../divider'
import { Icon } from '../icon'
import {
  List,
  ListDivider,
  ListItem,
  ListItemContainer,
  SEGMENTED_LIST_GAP,
  getListItemPosition,
} from '../list'
import type {
  ListItemChoiceProps,
  ListItemPosition,
  ListItemProps,
} from '../list'

const OUTER = lightTheme.shape.cornerLarge
const INNER = lightTheme.shape.cornerExtraSmall

const CORNERS: Record<ListItemPosition, ViewStyle> = {
  first: corners(OUTER, INNER),
  middle: corners(INNER, INNER),
  last: corners(INNER, OUTER),
  single: corners(OUTER, OUTER),
}

function corners(top: number, bottom: number): ViewStyle {
  return {
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    borderBottomLeftRadius: bottom,
    borderBottomRightRadius: bottom,
  }
}

function styleOf(testID: string): ViewStyle {
  return StyleSheet.flatten(screen.getByTestId(testID).props.style)
}

/** The host nodes right inside the root of the rendered tree. */
function rootChildren() {
  const root = screen.toJSON()
  if (root === null || Array.isArray(root)) throw new Error('No single root.')
  return (root.children ?? []).map((child) => {
    if (typeof child === 'string') throw new Error('The root has a text child.')
    return child
  })
}

type RowProps = Partial<ListItemProps> & ListItemChoiceProps

function Row({ id, ...props }: { id: string } & RowProps) {
  return <ListItem headlineText={id} testID={id} {...props} />
}

function expectPositions(positions: Record<string, ListItemPosition>) {
  for (const [id, position] of Object.entries(positions)) {
    expect({ id, ...styleOf(id) }).toMatchObject({ id, ...CORNERS[position] })
  }
}

describe('the corners of a segmented list', () => {
  // Functions, not elements: an element in an array literal needs a `key`.
  const cases: [
    string,
    () => ReactElement,
    Record<string, ListItemPosition>,
  ][] = [
    [
      'one row',
      () => (
        <List variant="segmented">
          <Row id="a" />
        </List>
      ),
      { a: 'single' },
    ],
    [
      'two rows',
      () => (
        <List variant="segmented">
          <Row id="a" />
          <Row id="b" />
        </List>
      ),
      { a: 'first', b: 'last' },
    ],
    [
      'three rows',
      () => (
        <List variant="segmented">
          <Row id="a" />
          <Row id="b" />
          <Row id="c" />
        </List>
      ),
      { a: 'first', b: 'middle', c: 'last' },
    ],
    [
      'a false child at each end',
      () => (
        <List variant="segmented">
          {false}
          <Row id="a" />
          <Row id="b" />
          {null}
        </List>
      ),
      { a: 'first', b: 'last' },
    ],
    [
      'a fragment and an array',
      () => (
        <List variant="segmented">
          <>
            <Row id="a" />
            <Row id="b" />
          </>
          {['c', 'd'].map((id) => (
            <Row key={id} id={id} />
          ))}
        </List>
      ),
      { a: 'first', b: 'middle', c: 'middle', d: 'last' },
    ],
    [
      'dividers and headlines, which are not rows',
      () => (
        <List variant="segmented">
          <List.Headline>Title</List.Headline>
          <Row id="a" />
          <ListDivider />
          <Row id="b" />
          <Divider />
        </List>
      ),
      { a: 'first', b: 'last' },
    ],
    [
      'a position on a row, which wins over its place',
      () => (
        <List variant="segmented">
          <Row id="a" position="middle" />
          <Row id="b" />
        </List>
      ),
      { a: 'middle', b: 'last' },
    ],
  ]

  it.each(cases)('follow the place of each row: %s', (_, render, positions) => {
    renderWithTheme(render())
    expectPositions(positions)
  })

  it('are all large on an item with no list and no position', () => {
    renderWithTheme(<Row id="a" variant="segmented" />)
    expectPositions({ a: 'single' })
  })

  it('follow getListItemPosition in a FlatList', () => {
    const data = ['a', 'b', 'c']
    renderWithTheme(
      <FlatList
        data={data}
        keyExtractor={(id) => id}
        renderItem={({ item, index }) => (
          <Row
            id={item}
            variant="segmented"
            position={getListItemPosition(index, data.length)}
          />
        )}
      />,
    )
    expectPositions({ a: 'first', b: 'middle', c: 'last' })
  })
})

describe('the corners of a pressable row', () => {
  const HOVERED = lightTheme.shape.cornerMedium
  const ACTIVE = lightTheme.shape.cornerLarge
  const noop = () => {}

  function renderRow(props: Partial<ListItemProps>) {
    const { flush, rerender } = renderSettled(
      <Row id="a" variant="segmented" onPress={noop} {...props} />,
    )
    return {
      send: (...events: string[]) => {
        for (const event of events) fireEvent(screen.getByTestId('a'), event)
        flush()
      },
      update: (next: Partial<ListItemProps>) =>
        rerender(
          <Row
            id="a"
            variant="segmented"
            onPress={noop}
            {...props}
            {...next}
          />,
        ),
    }
  }

  /** The focus ring is the first child of the row. */
  function ringStyle(): ViewStyle {
    const [ring] = rootChildren()
    return StyleSheet.flatten(ring.props.style)
  }

  describe.each(['first', 'middle', 'last', 'single'] as const)(
    'in the %s position',
    (position) => {
      it.each<[string, string[], number]>([
        ['hovered', ['hoverIn'], HOVERED],
        ['focused', ['focus'], ACTIVE],
        ['pressed', ['pressIn'], ACTIVE],
        ['focused and hovered', ['focus', 'hoverIn'], ACTIVE],
        ['pressed and hovered', ['hoverIn', 'pressIn'], ACTIVE],
      ])('take one size when %s', (_, events, corner) => {
        const { send } = renderRow({ position })
        send(...events)
        expect(styleOf('a')).toMatchObject(corners(corner, corner))
      })

      it('go back to rest', () => {
        const { send } = renderRow({ position })
        send('hoverIn', 'focus', 'pressIn')
        send('pressOut', 'blur')
        expect(styleOf('a')).toMatchObject(corners(HOVERED, HOVERED))
        send('hoverOut')
        expect(styleOf('a')).toMatchObject(CORNERS[position])
      })
    },
  )

  it('keep the focus ring 2dp inside', () => {
    const { send } = renderRow({ position: 'first' })
    expect(ringStyle()).toMatchObject(corners(OUTER - 2, INNER - 2))
    send('focus')
    expect(ringStyle()).toMatchObject(corners(ACTIVE - 2, ACTIVE - 2))
  })

  it('are never below 0 in a theme with square corners', () => {
    const shape = { ...lightTheme.shape, cornerExtraSmall: 0 }
    renderSettled(
      <Row id="a" variant="segmented" position="middle" onPress={noop} />,
      { theme: { ...lightTheme, shape } },
    )
    expect(ringStyle()).toMatchObject(corners(0, 0))
  })

  it('go back to rest when the row becomes disabled during a press', () => {
    const { send, update } = renderRow({ position: 'middle' })
    send('hoverIn', 'focus', 'pressIn')
    update({ disabled: true })
    expect(styleOf('a')).toMatchObject(CORNERS.middle)
    update({ disabled: false })
    expect(styleOf('a')).toMatchObject(CORNERS.middle)
  })

  it('leave the handlers of the consumer in place', () => {
    const onPressIn = jest.fn()
    const { send } = renderRow({ position: 'middle', onPressIn } as object)
    send('pressIn')
    expect(onPressIn).toHaveBeenCalledTimes(1)
    expect(styleOf('a')).toMatchObject(corners(ACTIVE, ACTIVE))
  })

  it('stay unset on a standard row', () => {
    const { send } = renderRow({ variant: 'standard', position: 'first' })
    send('pressIn')
    expect(styleOf('a').borderTopLeftRadius).toBeUndefined()
  })
})

describe('a selected row', () => {
  const { colors: themeColors } = lightTheme
  const noop = () => {}
  const TEXTS = {
    overlineText: 'Over',
    supportingText: 'More',
    trailingSupportingText: '10',
  }

  function ChoiceRow(props: RowProps) {
    return (
      <Row
        id="a"
        {...TEXTS}
        trailingContent={<Icon source="star" />}
        {...props}
      />
    )
  }

  function colorsOf() {
    const textColor = (text: string) =>
      StyleSheet.flatten(screen.getByText(text).props.style).color
    return {
      container: styleOf('a').backgroundColor,
      headline: textColor('a'),
      overline: textColor('Over'),
      supporting: textColor('More'),
      trailing: textColor('10'),
      icon: screen.getByText('star', { includeHiddenElements: true }).props
        .color,
    }
  }

  function contentColors(
    headline: string,
    secondary: string,
    icon = secondary,
  ) {
    return {
      headline,
      overline: secondary,
      supporting: secondary,
      trailing: secondary,
      icon,
    }
  }

  const SELECTED = {
    container: themeColors.secondaryContainer,
    ...contentColors(
      themeColors.onSecondaryContainer,
      themeColors.onSecondaryContainer,
    ),
  }

  describe.each(['standard', 'segmented'] as const)(
    'in a %s list',
    (variant) => {
      it.each<[string, RowProps]>([
        ['selected', { selected: true, onPress: noop }],
        ['checked', { checked: true, onPress: noop }],
        ['selected, with no press', { selected: true }],
      ])('takes the selected colors when %s', (_, props) => {
        renderWithTheme(<ChoiceRow variant={variant} {...props} />)
        expect(colorsOf()).toEqual(SELECTED)
      })

      it('takes one corner size on each side', () => {
        renderWithTheme(
          <>
            <Row id="static" variant={variant} position="middle" selected />
            <Row
              id="pressable"
              variant={variant}
              position="middle"
              selected
              onPress={noop}
            />
          </>,
        )
        expect(styleOf('static')).toMatchObject(corners(16, 16))
        expect(styleOf('pressable')).toMatchObject(corners(16, 16))
      })

      it('wins over the color of the list, and not over its own', () => {
        renderWithTheme(
          <List variant={variant} containerColor="#00FF00">
            <Row id="a" selected onPress={noop} />
            <Row id="own" selected onPress={noop} containerColor="#FF0000" />
          </List>,
        )
        expect(styleOf('a').backgroundColor).toBe(
          themeColors.secondaryContainer,
        )
        expect(styleOf('own').backgroundColor).toBe('#FF0000')
      })
    },
  )

  it.each<[string, RowProps, object]>([
    [
      'segmented',
      { variant: 'segmented', selected: false, onPress: noop },
      {
        container: themeColors.surfaceContainer,
        ...contentColors(themeColors.onSurface, themeColors.onSurfaceVariant),
      },
    ],
    [
      'segmented and disabled',
      { variant: 'segmented', selected: true, onPress: noop, disabled: true },
      {
        container: themeColors.surfaceContainer,
        ...contentColors(themeColors.onSurface, themeColors.onSurface),
      },
    ],
    [
      'standard',
      { selected: false, onPress: noop },
      {
        container: 'transparent',
        ...contentColors(
          themeColors.onSurface,
          themeColors.onSurfaceVariant,
          themeColors.onSurface,
        ),
      },
    ],
    [
      'standard and disabled',
      { selected: true, onPress: noop, disabled: true },
      {
        container: 'transparent',
        ...contentColors(
          themeColors.onSurface,
          themeColors.onSurfaceVariant,
          themeColors.onSurface,
        ),
      },
    ],
  ])('takes the plain colors when it is %s', (_, props, expected) => {
    renderWithTheme(<ChoiceRow {...props} />)
    expect(colorsOf()).toEqual(expected)
  })

  it('keeps the color that an icon sets', () => {
    renderWithTheme(
      <Row
        id="a"
        selected
        leadingContent={<Icon source="star" color="#FF0000" />}
      />,
    )
    const glyph = screen.getByText('star', { includeHiddenElements: true })
    expect(glyph.props.color).toBe('#FF0000')
  })

  it('derives its press color from the selected colors', () => {
    const { flush } = renderSettled(<Row id="a" selected onPress={noop} />)
    fireEvent(screen.getByTestId('a'), 'pressIn')
    flush()
    expect(styleOf('a').backgroundColor).toBe(
      blendColor(
        themeColors.secondaryContainer,
        themeColors.onSecondaryContainer,
        lightTheme.stateLayer.pressedOpacity,
      ),
    )
  })

  it('moves its corners on a change, and keeps them on hover', () => {
    const row = (selected: boolean) => (
      <Row
        id="a"
        variant="segmented"
        position="first"
        selected={selected}
        onPress={noop}
      />
    )
    const { flush, rerender } = renderSettled(row(false))
    expect(styleOf('a')).toMatchObject(CORNERS.first)

    rerender(row(true))
    expect(styleOf('a')).toMatchObject(corners(OUTER, OUTER))
    fireEvent(screen.getByTestId('a'), 'hoverIn')
    flush()
    expect(styleOf('a')).toMatchObject(corners(OUTER, OUTER))
    fireEvent(screen.getByTestId('a'), 'hoverOut')
    flush()

    rerender(row(false))
    expect(styleOf('a')).toMatchObject(CORNERS.first)
  })

  it('keeps the focus ring 2dp inside a selected standard row', () => {
    const ringRadius = () =>
      StyleSheet.flatten(rootChildren()[0].props.style).borderRadius
    const row = (selected: boolean) => (
      <Row id="a" selected={selected} onPress={noop} />
    )
    const { rerender } = renderSettled(row(false))
    expect(ringRadius()).toBe(INNER)
    rerender(row(true))
    expect(ringRadius()).toBe(OUTER - 2)
  })

  it('keeps its content mounted on a change', () => {
    const onMount = jest.fn()
    function Content() {
      useEffect(onMount, [])
      return null
    }
    const row = (selected: boolean) => (
      <Row
        id="a"
        selected={selected}
        onPress={noop}
        leadingContent={<Content />}
      />
    )
    const { rerender } = renderSettled(row(false))
    rerender(row(true))
    rerender(row(false))
    expect(onMount).toHaveBeenCalledTimes(1)
  })

  it.each<[string, RowProps, string, boolean | undefined]>([
    ['selected', { selected: true }, 'radio', true],
    ['not selected', { selected: false }, 'radio', false],
    ['checked', { checked: true }, 'checkbox', true],
    ['not checked', { checked: false }, 'checkbox', false],
    ['no choice', {}, 'button', undefined],
  ])('gives a pressable row its role: %s', (_, props, role, isChecked) => {
    renderWithTheme(<Row id="a" onPress={noop} {...props} />)
    const { accessibilityRole, accessibilityState } =
      screen.getByTestId('a').props
    expect(accessibilityRole).toBe(role)
    expect(accessibilityState?.checked).toBe(isChecked)
  })

  it('gives a row with no press no role', () => {
    renderWithTheme(<Row id="a" selected />)
    const { props } = screen.getByTestId('a')
    expect(props.accessibilityRole ?? props.role).toBeUndefined()
    expect(props['aria-checked']).toBeUndefined()
  })

  // The directive is the assertion: it fails the type check if the type stops
  // rejecting the pair. A consumer on plain JS gets no type error, so
  // `selected` wins.
  it('is one kind of choice, not both', () => {
    renderWithTheme(
      // @ts-expect-error - an item is a radio choice or a checkbox, not both
      <ListItem
        headlineText="a"
        testID="a"
        selected={false}
        checked
        onPress={noop}
      />,
    )
    expect(screen.getByTestId('a').props.accessibilityRole).toBe('radio')
  })

  // `ListItemProps` stays an interface with no choice props. With a union in
  // it, both wrappers fail the type check.
  it('leaves wrappers of ListItemProps valid', () => {
    interface Extended extends ListItemProps {
      id: string
    }
    interface Narrowed extends Omit<ListItemProps, 'trailingContent'> {
      selected?: boolean
    }
    const First = ({ id, ...props }: Extended) => (
      <ListItem {...props} testID={id} />
    )
    const Second = (props: Narrowed) => <ListItem {...props} />
    renderWithTheme(
      <>
        <First id="first" headlineText="First" />
        <Second testID="second" headlineText="Second" selected />
      </>,
    )
    expect(styleOf('first').backgroundColor).toBe('transparent')
    expect(styleOf('second').backgroundColor).toBe(
      themeColors.secondaryContainer,
    )
  })
})

describe('List.ItemContainer', () => {
  it('is also exported on its own', () => {
    expect(List.ItemContainer).toBe(ListItemContainer)
  })

  it('takes its place among the items', () => {
    renderWithTheme(
      <List variant="segmented">
        <List.ItemContainer testID="a" />
        <Row id="b" />
        <>
          <List.ItemContainer testID="c" />
          {false}
        </>
        <List.ItemContainer testID="d" />
      </List>,
    )
    expectPositions({ a: 'first', b: 'middle', c: 'middle', d: 'last' })
  })

  it('takes a position and a variant outside a List', () => {
    renderWithTheme(
      <>
        <List.ItemContainer testID="a" variant="segmented" position="last" />
        <List.ItemContainer testID="b" variant="segmented" />
      </>,
    )
    expectPositions({ a: 'last', b: 'single' })
  })

  it('takes its own position before its place', () => {
    renderWithTheme(
      <List variant="segmented">
        <List.ItemContainer testID="a" position="middle" />
      </List>,
    )
    expectPositions({ a: 'middle' })
  })

  it.each<[string, string | undefined, string | undefined, string]>([
    [
      'surfaceContainer',
      undefined,
      undefined,
      lightTheme.colors.surfaceContainer,
    ],
    ['the color of the list', '#00FF00', undefined, '#00FF00'],
    ['its own color first', '#00FF00', '#FF0000', '#FF0000'],
  ])('is filled with %s', (_, listColor, ownColor, expected) => {
    renderWithTheme(
      <List variant="segmented" containerColor={listColor}>
        <List.ItemContainer testID="a" containerColor={ownColor} />
      </List>,
    )
    expect(styleOf('a').backgroundColor).toBe(expected)
  })

  it('has no fill and no corners in a standard list', () => {
    renderWithTheme(
      <List>
        <List.ItemContainer testID="a" position="first" />
      </List>,
    )
    expect(styleOf('a')).toEqual({ backgroundColor: 'transparent' })
  })

  it('renders its children in a plain view, with the props and style of the consumer', () => {
    renderWithTheme(
      <List variant="segmented">
        <List.ItemContainer
          testID="a"
          aria-label="Output power"
          style={{ padding: 8, borderTopLeftRadius: 0 }}
        >
          <View testID="content" />
        </List.ItemContainer>
      </List>,
    )
    const { props } = screen.getByTestId('a')
    expect(screen.getByTestId('content')).toBeTruthy()
    expect(props['aria-label'] ?? props.accessibilityLabel).toBe('Output power')
    expect(props.accessibilityRole ?? props.role).toBeUndefined()
    expect(styleOf('a')).toMatchObject({ padding: 8, borderTopLeftRadius: 0 })
  })
})

describe('getListItemPosition', () => {
  it.each<[number, number, ListItemPosition]>([
    [0, 0, 'single'],
    [0, 1, 'single'],
    [0, 2, 'first'],
    [1, 2, 'last'],
    [0, 3, 'first'],
    [1, 3, 'middle'],
    [2, 3, 'last'],
  ])('index %i of %i is %s', (index, count, position) => {
    expect(getListItemPosition(index, count)).toBe(position)
  })
})

describe('the sizes of a segmented list', () => {
  it('puts the gap between the rows, not under the headline', () => {
    renderWithTheme(
      <List variant="segmented" headline="Title" testID="list">
        <Row id="a" />
        <Row id="b" />
      </List>,
    )
    expect(SEGMENTED_LIST_GAP).toBe(2)
    expect(styleOf('list').gap).toBeUndefined()
    const [headline, rows] = rootChildren()
    expect(headline.props.role).toBe('heading')
    expect(StyleSheet.flatten(rows.props.style)).toEqual({
      gap: SEGMENTED_LIST_GAP,
    })
  })

  it('gives a row the segmented paddings and content gaps', () => {
    renderWithTheme(
      <Row
        id="a"
        variant="segmented"
        leadingContent={<View testID="leading" />}
        trailingContent={<View testID="trailing" />}
      />,
    )
    expect(styleOf('a')).toMatchObject({
      paddingStart: 16,
      paddingEnd: 16,
      paddingVertical: 10,
      minHeight: 56,
    })
    const wrapperOf = (testID: string) =>
      StyleSheet.flatten(screen.getByTestId(testID).parent?.parent?.props.style)
    expect(wrapperOf('leading')).toMatchObject({ marginEnd: 12 })
    expect(wrapperOf('trailing')).toMatchObject({ marginStart: 12 })
  })

  it.each([
    [72, { supportingText: 'More' }],
    [88, { supportingText: 'More', overlineText: 'Over' }],
  ])('keeps the minimum height of %i', (minHeight, props) => {
    renderWithTheme(<Row id="a" variant="segmented" {...props} />)
    expect(styleOf('a').minHeight).toBe(minHeight)
  })
})

describe('the color of a segmented list', () => {
  const noop = () => {}

  it.each([
    ['static', {}],
    ['pressable', { onPress: noop }],
    ['disabled', { onPress: noop, disabled: true }],
  ])('fills a %s row with surfaceContainer', (_, props) => {
    renderWithTheme(
      <List variant="segmented">
        <Row id="a" {...props} />
      </List>,
    )
    expect(styleOf('a').backgroundColor).toBe(
      lightTheme.colors.surfaceContainer,
    )
  })

  it.each(['standard', 'segmented'] as const)(
    'takes the containerColor of a %s list, and the one of the row first',
    (variant) => {
      renderWithTheme(
        <List variant={variant} containerColor="#00FF00">
          <Row id="static" />
          <Row id="pressable" onPress={noop} />
          <Row id="disabled" onPress={noop} disabled />
          <Row id="own" onPress={noop} containerColor="#FF0000" />
        </List>,
      )
      expect(styleOf('static').backgroundColor).toBe('#00FF00')
      expect(styleOf('pressable').backgroundColor).toBe('#00FF00')
      expect(styleOf('disabled').backgroundColor).toBe('#00FF00')
      expect(styleOf('own').backgroundColor).toBe('#FF0000')
    },
  )
})

describe('a standard list', () => {
  it('adds no wrapper, corners or fill, also with a position', () => {
    renderWithTheme(
      <List>
        <Row id="a" position="first" />
        <Row id="b" />
      </List>,
    )
    expect(rootChildren().map((row) => row.props.testID)).toEqual(['a', 'b'])
    expect(styleOf('a').backgroundColor).toBe('transparent')
    expect(styleOf('a').borderTopLeftRadius).toBeUndefined()
  })

  it('stays standard inside a segmented list', () => {
    renderWithTheme(
      <List variant="segmented" containerColor="#00FF00">
        <List>
          <Row id="a" />
        </List>
      </List>,
    )
    expect(styleOf('a').backgroundColor).toBe('transparent')
    expect(styleOf('a').borderTopLeftRadius).toBeUndefined()
  })
})
