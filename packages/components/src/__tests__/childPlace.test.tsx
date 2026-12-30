import { Fragment, isValidElement } from 'react'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { flattenChildren, placeOf } from '../internal/childPlace'

function testIDs(nodes: ReactNode[]) {
  return nodes.map((node) =>
    isValidElement<{ testID?: string }>(node) ? node.props.testID : node,
  )
}

function keys(nodes: ReactNode[]) {
  return nodes.map((node) => (isValidElement(node) ? node.key : null))
}

describe('placeOf', () => {
  it.each([
    [1, ['single']],
    [2, ['first', 'last']],
    [3, ['first', 'middle', 'last']],
    [4, ['first', 'middle', 'middle', 'last']],
  ])('places each of %i children', (count, places) => {
    const actual = Array.from({ length: count }, (_, index) =>
      placeOf(index, count),
    )
    expect(actual).toEqual(places)
  })
})

describe('flattenChildren', () => {
  it('opens arrays and nested fragments, in order', () => {
    const nodes = flattenChildren([
      <View key="a" testID="a" />,
      ['b', 'c'].map((id) => <View key={id} testID={id} />),
      <Fragment key="outer">
        <View testID="d" />
        <>
          <View testID="e" />
        </>
      </Fragment>,
    ])
    expect(testIDs(nodes)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('drops the children that render nothing', () => {
    const nodes = flattenChildren([
      false,
      null,
      <View key="a" testID="a" />,
      undefined,
    ])
    expect(testIDs(nodes)).toEqual(['a'])
  })

  it('gives different keys to the same key in two fragments', () => {
    const nodes = flattenChildren([
      <Fragment key="one">
        <View key="row" testID="a" />
      </Fragment>,
      <Fragment key="two">
        <View key="row" testID="b" />
      </Fragment>,
    ])
    expect(testIDs(nodes)).toEqual(['a', 'b'])
    expect(new Set(keys(nodes)).size).toBe(2)
  })
})
