import { renderWithTheme } from '@rootnative/utils/test'
import type { ReactElement } from 'react'
import { Dimensions, Text } from 'react-native'
import { Grid } from '../layout/Grid'
import { GridCell } from '../layout/GridCell'
import type { GridCellProps, GridProps } from '../layout/types'
import { childrenOf, rootOf } from '../test-support/rendered-node'

jest.mock('../layout/supportsMinWidth', () => ({ supportsMinWidth: true }))

type CellStyle = Record<string, unknown>

const basis = (span: number, columns: number) => `${(100 * span) / columns}%`

const mockWidth = (width: number) =>
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width, height: 800, scale: 2, fontScale: 1 })

function cellStyles(ui: ReactElement): CellStyle[] {
  const { toJSON } = renderWithTheme(ui)
  return childrenOf(rootOf(toJSON()))
    .filter((child) => child.type === 'View')
    .map((child) => {
      const style = child.props.style
      return (Array.isArray(style) ? style[0] : style) as CellStyle
    })
}

const defaultCell = (columns: GridProps['columns']) =>
  cellStyles(
    <Grid columns={columns}>
      <Text>A</Text>
    </Grid>,
  )[0]

const spanCell = (columns: GridProps['columns'], span: GridCellProps['span']) =>
  cellStyles(
    <Grid columns={columns}>
      <GridCell span={span}>
        <Text>A</Text>
      </GridCell>
    </Grid>,
  )[0]

afterEach(() => {
  jest.restoreAllMocks()
})

describe('Grid with the unstable_minWidth style key', () => {
  it('writes a plain number as one basis, with no width key', () => {
    const cell = defaultCell(3)
    expect(cell.flexBasis).toBe(basis(1, 3))
    expect(cell).not.toHaveProperty('unstable_minWidth')
  })

  it('writes the basis of each breakpoint from its window width up', () => {
    const cell = defaultCell({ compact: 1, medium: 2, expanded: 4 })
    expect(cell.flexBasis).toBe('100%')
    expect(cell.unstable_minWidth).toEqual({
      600: { flexBasis: '50%' },
      840: { flexBasis: '25%' },
    })
  })

  it('gives an unset breakpoint the value of the nearest smaller one', () => {
    const cell = defaultCell({ compact: 1, expanded: 3 })
    expect(cell.flexBasis).toBe('100%')
    expect(cell.unstable_minWidth).toEqual({ 840: { flexBasis: basis(1, 3) } })
  })

  it('writes no width key for a map with one value', () => {
    const cell = defaultCell({ compact: 2, large: 2 })
    expect(cell.flexBasis).toBe('50%')
    expect(cell).not.toHaveProperty('unstable_minWidth')
  })

  it('freezes a style with the width key', () => {
    expect(Object.isFrozen(defaultCell({ compact: 1, medium: 2 }))).toBe(true)
  })

  it('gives the same style at each window width', () => {
    const columns = { compact: 1, medium: 2, expanded: 4 }
    mockWidth(400)
    const narrow = defaultCell(columns)
    jest.restoreAllMocks()
    mockWidth(1300)
    expect(defaultCell(columns)).toEqual(narrow)
  })
})

describe('Grid.Cell with the unstable_minWidth style key', () => {
  it('clamps the span to the columns of each breakpoint', () => {
    const cell = spanCell({ compact: 2, expanded: 4 }, 3)
    expect(cell.flexBasis).toBe('100%')
    expect(cell.unstable_minWidth).toEqual({ 840: { flexBasis: '75%' } })
  })

  it('writes a span map against a plain column count', () => {
    const cell = spanCell(12, { compact: 12, expanded: 7 })
    expect(cell.flexBasis).toBe('100%')
    expect(cell.unstable_minWidth).toEqual({
      840: { flexBasis: basis(7, 12) },
    })
  })

  it('writes a key only where the basis changes', () => {
    const cell = spanCell(
      { compact: 4, medium: 8, expanded: 12 },
      { compact: 4, medium: 4, expanded: 6 },
    )
    expect(cell.flexBasis).toBe('100%')
    expect(cell.unstable_minWidth).toEqual({ 600: { flexBasis: '50%' } })
  })

  it('keeps a style of the consumer after the cell style', () => {
    const consumerStyle = { flexBasis: '10%' } as const
    const { toJSON } = renderWithTheme(
      <Grid columns={{ compact: 1, medium: 2 }}>
        <GridCell style={consumerStyle}>
          <Text>A</Text>
        </GridCell>
      </Grid>,
    )
    const [cell] = childrenOf(rootOf(toJSON()))
    expect(cell.props.style[1]).toBe(consumerStyle)
  })
})
