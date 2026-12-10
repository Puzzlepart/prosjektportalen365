import { termNumbersOf, termValuesOf, withTermNames } from './termNames'

/**
 * Term values as SharePoint's REST API gives them for list items: the `Label` is the term's number
 * in the site's hidden list of terms, not its name, and so is the text of a term field read with
 * the items' texts expanded.
 */
const NORTH = { Label: '7', TermGuid: '11111111-1111-4111-8111-111111111111', WssId: 7 }
const SOUTH = { Label: '3', TermGuid: '22222222-2222-4222-8222-222222222222', WssId: 3 }
const NAMES = new Map([
  [7, 'Region nord'],
  [3, 'Region sør']
])

describe('termValuesOf', () => {
  it('gives the term of a field with one term', () => {
    expect(termValuesOf(NORTH)).toEqual([NORTH])
  })

  it('gives the terms of a field with several, as a list or as `results`', () => {
    expect(termValuesOf([NORTH, SOUTH])).toEqual([NORTH, SOUTH])
    expect(termValuesOf({ results: [NORTH, SOUTH] })).toEqual([NORTH, SOUTH])
  })

  it('gives none for a value that is not a term, or a list with something else in it', () => {
    expect(termValuesOf('Region nord')).toEqual([])
    expect(termValuesOf({ Id: 12, Title: 'Kari Nordmann' })).toEqual([])
    expect(termValuesOf([NORTH, { Id: 12 }])).toEqual([])
    expect(termValuesOf([])).toEqual([])
    expect(termValuesOf(null)).toEqual([])
  })
})

describe('termNumbersOf', () => {
  it("gives each term's number once, from every field of every item", () => {
    const items = [
      { Id: 1, GtcArea: NORTH, GtcTags: [NORTH, SOUTH], Title: 'Rapport' },
      { Id: 2, GtcArea: SOUTH, AttachmentFiles: [{ FileName: 'Snapshot.png' }] }
    ]
    expect(termNumbersOf(items).sort()).toEqual([3, 7])
  })

  it('gives none for items without terms, and leaves out a term without a number', () => {
    expect(termNumbersOf([{ Id: 1, Title: 'Rapport' }])).toEqual([])
    expect(termNumbersOf([{ Id: 1, GtcArea: { ...NORTH, WssId: -1 } }])).toEqual([])
  })
})

describe('withTermNames', () => {
  it("gives a term field the term's name as its text, where SharePoint gave its number", () => {
    const [item] = withTermNames(
      [{ Id: 1, GtcArea: NORTH, FieldValuesAsText: { GtcArea: '7', Title: 'R' } }],
      NAMES
    )
    expect(item.FieldValuesAsText).toEqual({ GtcArea: 'Region nord', Title: 'R' })
    // The value itself is as SharePoint gave it.
    expect(item.GtcArea).toBe(NORTH)
  })

  it('gives a field with several terms their names, separated as SharePoint separates them', () => {
    const [item] = withTermNames(
      [{ Id: 1, GtcTags: [NORTH, SOUTH], FieldValuesAsText: { GtcTags: '7;3' } }],
      NAMES
    )
    expect(item.FieldValuesAsText.GtcTags).toBe('Region nord;Region sør')
  })

  it('keeps the text of a field with a term whose name is not known, and items without terms', () => {
    const unknown = { Id: 1, GtcArea: { ...NORTH, WssId: 9 }, FieldValuesAsText: {} }
    const plain = { Id: 2, Title: 'Rapport', FieldValuesAsText: { Title: 'Rapport' } }
    const [first, second] = withTermNames([unknown, plain], NAMES)
    expect(first).toBe(unknown)
    expect(second).toBe(plain)
    expect(withTermNames([unknown], new Map())).toEqual([unknown])
  })
})
