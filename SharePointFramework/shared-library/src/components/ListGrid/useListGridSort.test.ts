import { act, renderHook } from '@testing-library/react'
import { IListColumn } from '../../types'
import { IListGridSort, useListGridSort } from './useListGridSort'

/**
 * The sort of a list that sorts its own rows (the dynamic list): by a column as its type of data
 * reads, the column marked for its header's arrow, a header's click that sorts ascending first and
 * then the other way, the column menu's choice, and the rows it is given left as they were.
 */
// The data type rides on the column, which `IListColumn` does not declare, as the list read and
// the hub's columns put it there.
const COLUMNS = [
  { key: 'Title', fieldName: 'Title', name: 'Tittel', minWidth: 100, dataType: 'text' },
  { key: 'Cost', fieldName: 'Cost', name: 'Kostnad', minWidth: 100, dataType: 'number' }
] as unknown as IListColumn[]

const ITEMS = [
  { Title: 'bravo', Cost: 30 },
  { Title: 'Alfa', Cost: 4 },
  { Title: 'Charlie', Cost: 100 }
]

const titles = (rows: Record<string, any>[]) => rows.map((row) => row.Title)

function sortOf(initialSort?: IListGridSort, items = ITEMS, columns = COLUMNS) {
  return renderHook(({ rows, cols }) => useListGridSort(rows, cols, initialSort), {
    initialProps: { rows: items, cols: columns }
  })
}

describe('useListGridSort', () => {
  it("keeps the rows' order without a sort, and starts with the sort it is given", () => {
    expect(titles(sortOf().result.current.items)).toEqual(['bravo', 'Alfa', 'Charlie'])
    const { result } = sortOf({ fieldName: 'Title', descending: false })
    expect(titles(result.current.items)).toEqual(['Alfa', 'bravo', 'Charlie'])
  })

  it('sorts a column as its data reads: numbers by value, text ignoring case', () => {
    const { result } = sortOf({ fieldName: 'Cost', descending: false })
    // As text, 100 would come before 30 and 4.
    expect(result.current.items.map((row) => row.Cost)).toEqual([4, 30, 100])
    act(() => result.current.sortBy(COLUMNS[0], true))
    expect(titles(result.current.items)).toEqual(['Charlie', 'bravo', 'Alfa'])
  })

  it('marks the sorted column, and which way, for the arrow in its header', () => {
    const { result } = sortOf({ fieldName: 'Cost', descending: true })
    expect(result.current.columns.map((c) => [c.key, c.isSorted, c.isSortedDescending])).toEqual([
      ['Title', false, false],
      ['Cost', true, true]
    ])
  })

  it("sorts on a header's click ascending first, then the other way, and another column from the start", () => {
    const { result } = sortOf()
    act(() => result.current.toggleSort(COLUMNS[1]))
    expect(result.current.sort).toEqual({ fieldName: 'Cost', descending: false })
    act(() => result.current.toggleSort(COLUMNS[1]))
    expect(result.current.sort).toEqual({ fieldName: 'Cost', descending: true })
    act(() => result.current.toggleSort(COLUMNS[0]))
    expect(result.current.sort).toEqual({ fieldName: 'Title', descending: false })
  })

  it('goes back to the sort it started with when the sort is taken away, or to none', () => {
    const started = sortOf({ fieldName: 'Title', descending: false })
    act(() => started.result.current.sortBy(COLUMNS[1], true))
    expect(titles(started.result.current.items)).toEqual(['Charlie', 'bravo', 'Alfa'])
    act(() => started.result.current.clearSort())
    expect(started.result.current.sort).toEqual({ fieldName: 'Title', descending: false })
    expect(titles(started.result.current.items)).toEqual(['Alfa', 'bravo', 'Charlie'])
    const unsorted = sortOf()
    act(() => unsorted.result.current.sortBy(COLUMNS[0], false))
    act(() => unsorted.result.current.clearSort())
    expect(unsorted.result.current.sort).toBeUndefined()
    expect(titles(unsorted.result.current.items)).toEqual(['bravo', 'Alfa', 'Charlie'])
    expect(unsorted.result.current.columns.some((column) => column.isSorted)).toBe(false)
  })

  it('leaves the rows it is given as they were, and their order when the sorted column is gone', () => {
    const items = [...ITEMS]
    const { result, rerender } = sortOf({ fieldName: 'Title', descending: false }, items)
    expect(titles(items)).toEqual(['bravo', 'Alfa', 'Charlie'])
    expect(result.current.items).not.toBe(items)
    rerender({ rows: items, cols: [COLUMNS[1]] })
    expect(result.current.items).toBe(items)
  })
  it('sorts a column by its own order where the caller gives one, and turns it the other way', () => {
    // A person sorts by name, which the field's value (an object) does not read as.
    const people = [
      { Lead: { name: 'Åse' } },
      { Lead: { name: 'Bjørn' } },
      { Lead: { name: 'Anne' } }
    ]
    const columns = [{ key: 'Lead', fieldName: 'Lead', name: 'Leder', minWidth: 100 }]
    const byName = (a: Record<string, any>, b: Record<string, any>) =>
      a.Lead.name.localeCompare(b.Lead.name, 'nb')
    const { result } = renderHook(() =>
      useListGridSort(people, columns, { fieldName: 'Lead', descending: false }, (column) =>
        column.key === 'Lead' ? byName : undefined
      )
    )
    expect(result.current.items.map((row) => row.Lead.name)).toEqual(['Anne', 'Bjørn', 'Åse'])
    act(() => result.current.toggleSort(columns[0]))
    expect(result.current.items.map((row) => row.Lead.name)).toEqual(['Åse', 'Bjørn', 'Anne'])
  })
})
