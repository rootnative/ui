import { lightTheme } from '@rootnative/core'
import { renderSettled, renderWithTheme } from '@rootnative/utils/test'
import { fireEvent, screen } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import type { ViewStyle } from 'react-native'
import { Divider } from '../divider'
import {
  List,
  ListDivider,
  ListItem,
  SEGMENTED_LIST_GAP,
  getListItemPosition,
} from '../list'
import type { ListItemPosition, ListItemProps } from '../list'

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

function Row({ id, ...props }: { id: string } & Partial<ListItemProps>) {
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
