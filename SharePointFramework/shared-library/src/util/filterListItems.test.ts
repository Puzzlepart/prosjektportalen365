import { filterListItems } from './filterListItems'

/**
 * The rows a list shows: narrowed by the search term across the columns, ignoring case, and by
 * the active filters, every filter having to match. The dynamic list and the idea module's
 * overview show what this returns, and their Excel export holds the same rows.
 */
const columns = [
  { key: 'Title', fieldName: 'Title', name: 'Tittel', minWidth: 100 },
  { key: 'Status', fieldName: 'Status', name: 'Status', minWidth: 100 }
]
const items = [
  { Title: 'Design av bane', Status: 'Pågår' },
  { Title: 'Åpning', Status: 'Ferdig' },
  { Title: 'Baneplan', Status: 'Ferdig' }
]

const titles = (rows: Record<string, any>[]) => rows.map((row) => row.Title)

describe('filterListItems', () => {
  it('gives every row, as a new array, without a search or filters', () => {
    const result = filterListItems(items, columns, '', {})
    expect(titles(result)).toEqual(['Design av bane', 'Åpning', 'Baneplan'])
    expect(result).not.toBe(items)
    expect(titles(filterListItems(items, columns, '   '))).toHaveLength(3)
  })

  it('searches every column, ignoring case', () => {
    expect(titles(filterListItems(items, columns, 'BANE'))).toEqual(['Design av bane', 'Baneplan'])
    expect(titles(filterListItems(items, columns, 'ferdig'))).toEqual(['Åpning', 'Baneplan'])
    expect(filterListItems(items, undefined, 'bane')).toEqual([])
  })

  it('applies the active filters, every one of them', () => {
    expect(titles(filterListItems(items, columns, '', { Status: ['Ferdig'] }))).toEqual([
      'Åpning',
      'Baneplan'
    ])
    expect(
      titles(filterListItems(items, columns, '', { Status: ['Ferdig'], Title: ['Åpning'] }))
    ).toEqual(['Åpning'])
    expect(filterListItems(items, columns, '', { Status: [] })).toHaveLength(3)
  })

  it('keeps a row that holds one of the values among several, terms, people or a lookup', () => {
    const rows = [
      { Title: 'Alfa', Members: 'Kari;Ola', Area: '1;#Nord;#2;#Sør' },
      { Title: 'Bravo', Members: 'Ola', Area: '2;#Sør' },
      { Title: 'Charlie', Members: 'Per', Area: '' }
    ]
    const filtered = (filters: Record<string, string[]>) =>
      titles(filterListItems(rows, columns, '', filters))
    expect(filtered({ Members: ['Ola'] })).toEqual(['Alfa', 'Bravo'])
    expect(filtered({ Members: ['Kari', 'Per'] })).toEqual(['Alfa', 'Charlie'])
    expect(filtered({ Area: ['1;#Nord'] })).toEqual(['Alfa'])
  })

  it('combines the search and the filters', () => {
    expect(titles(filterListItems(items, columns, 'bane', { Status: ['Ferdig'] }))).toEqual([
      'Baneplan'
    ])
  })

  it('gives nothing without rows', () => {
    expect(filterListItems(undefined, columns, 'bane')).toEqual([])
  })
})
