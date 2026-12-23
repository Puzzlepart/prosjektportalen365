import { act, renderHook } from '@testing-library/react'
import { useSectionList } from './useSectionList'

/**
 * A setup section's list with the column menu (D79): sorted from the menu, the sort taken away
 * back to the section's own order, grouped by a column that can be grouped by, and no grouping
 * offered where no column can be.
 */
describe('useSectionList', () => {
  const title = { key: 'text', fieldName: 'text', name: 'Tittel', data: { type: 'Text' } } as any
  const type = {
    key: 'contentType',
    fieldName: 'contentType',
    name: 'Innholdstype',
    data: { type: 'Text', isGroupable: true }
  } as any
  const rows = [
    { key: 'a', text: 'Risiko', kind: 'Listeinnhold' },
    { key: 'b', text: 'Aktiviteter', kind: 'Planneroppgaver' },
    { key: 'c', text: 'Milepæler', kind: 'Listeinnhold' }
  ]
  const textOf = (row: any, column: any) =>
    column.fieldName === 'contentType' ? row.kind : String(row[column.fieldName] ?? '')
  const texts = (items: any[]) => items.map((row) => row.text)

  it("keeps the section's order until the menu sorts, and goes back to it when the sort is taken away", () => {
    const { result } = renderHook(() => useSectionList(rows, [title, type], textOf))
    expect(texts(result.current.items)).toEqual(['Risiko', 'Aktiviteter', 'Milepæler'])
    act(() => result.current.menuProps.onSort(title, false))
    expect(texts(result.current.items)).toEqual(['Aktiviteter', 'Milepæler', 'Risiko'])
    act(() => result.current.menuProps.onClearSort(title))
    expect(texts(result.current.items)).toEqual(['Risiko', 'Aktiviteter', 'Milepæler'])
  })

  it('groups by the content type, and offers no grouping where no column can be grouped by', () => {
    const { result } = renderHook(() => useSectionList(rows, [title, type], textOf))
    act(() => result.current.menuProps.onGroupBy(type))
    expect(result.current.groups.map((group) => group.name)).toEqual([
      'Innholdstype: Listeinnhold',
      'Innholdstype: Planneroppgaver'
    ])
    const titlesOnly = renderHook(() => useSectionList(rows, [title], textOf))
    expect(titlesOnly.result.current.menuProps.onGroupBy).toBeUndefined()
  })
})
