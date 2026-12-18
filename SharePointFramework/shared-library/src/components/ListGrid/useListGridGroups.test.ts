import { act, renderHook } from '@testing-library/react'
import { groupListItems, isGroupableType, useListGridGroups } from './useListGridGroups'

/**
 * Grouping a list by a column from its menu, as the overviews group: by the text a row shows, the
 * groups in Norwegian order and «Ikke satt» last.
 */
describe('useListGridGroups', () => {
  const column = { key: 'status', fieldName: 'GtStatus', name: 'Status' } as any
  const rows = [
    { title: 'A', status: 'Åpen' },
    { title: 'B', status: '' },
    { title: 'C', status: 'Lukket' },
    { title: 'D', status: 'Åpen' }
  ]
  const textOf = (row: { title: string; status: string }) => row.status

  it('groups the rows by their text in Norwegian order, «Ikke satt» last, the rows in their order', () => {
    const { items, groups } = groupListItems(rows, column, textOf)
    expect(items.map((row) => row.title)).toEqual(['C', 'A', 'D', 'B'])
    expect(groups).toEqual([
      { key: 'status:Lukket', name: 'Status: Lukket', startIndex: 0, count: 1 },
      { key: 'status:Åpen', name: 'Status: Åpen', startIndex: 1, count: 2 },
      { key: 'status:', name: 'Status: Ikke satt', startIndex: 3, count: 1 }
    ])
  })

  it('groups by a column chosen from the menu, and takes the grouping away when it is chosen again', () => {
    const textFor = (c: any) => (c.fieldName === 'GtStatus' ? textOf : undefined)
    const { result } = renderHook(() => useListGridGroups(rows, textFor))
    expect(result.current.groups).toBeUndefined()
    act(() => result.current.onGroupBy(column))
    expect(result.current.groupedBy).toBe('GtStatus')
    expect(result.current.groups.map((group) => group.name)).toEqual([
      'Status: Lukket',
      'Status: Åpen',
      'Status: Ikke satt'
    ])
    act(() => result.current.onGroupBy(column))
    expect(result.current.groupedBy).toBeUndefined()
    expect(result.current.items).toBe(rows)
  })

  it('groups by types whose values repeat, not by a note, a link, a date, a number or a yes/no', () => {
    for (const type of [
      'Text',
      'Choice',
      'Lookup',
      'UserMulti',
      'TaxonomyFieldTypeMulti',
      'tags'
    ]) {
      expect(isGroupableType(type)).toBe(true)
    }
    for (const type of ['Note', 'URL', 'DateTime', 'Number', 'Currency', 'Boolean', undefined]) {
      expect(isGroupableType(type)).toBe(false)
    }
  })
})
