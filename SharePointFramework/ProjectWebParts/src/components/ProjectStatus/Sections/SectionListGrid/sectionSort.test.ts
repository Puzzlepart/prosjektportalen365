import { blanksLast, parseSectionDate, parseSectionNumber, sectionCompareFor } from './sectionSort'

/**
 * A status report section's values are the text SharePoint shows, in the site's language: the
 * numbers and dates are read from it to sort by value, not as text, where «10» came before «9».
 */
describe('sectionSort', () => {
  it('reads a number as a Norwegian or an English site writes it, an amount with its currency too', () => {
    expect(parseSectionNumber('16')).toBe(16)
    expect(parseSectionNumber('2 500,5')).toBe(2500.5)
    expect(parseSectionNumber('2,500.5')).toBe(2500.5)
    expect(parseSectionNumber('kr 2 500,00')).toBe(2500)
    expect(parseSectionNumber('-3')).toBe(-3)
    expect(parseSectionNumber('')).toBeNaN()
    expect(parseSectionNumber('Lav')).toBeNaN()
  })

  it('reads a date day first with dots, month first with slashes, or as an ISO date', () => {
    const march15 = Date.UTC(2026, 2, 15)
    expect(parseSectionDate('15.03.2026')).toBe(march15)
    expect(parseSectionDate('15.3.2026 12:00')).toBe(march15)
    expect(parseSectionDate('3/15/2026')).toBe(march15)
    expect(parseSectionDate('2026-03-15T00:00:00Z')).toBe(march15)
    expect(parseSectionDate('')).toBeNaN()
  })

  it('sorts numbers and dates by value, a calculated column by value where both rows show a number, and leaves text to the shared sort', () => {
    const sortBy = (type: string, values: string[]) =>
      values
        .map((value) => ({ F: value }))
        .sort(sectionCompareFor({ key: 'F', fieldName: 'F', name: 'F', data: { type } } as any))
        .map((row) => row.F)
    expect(sortBy('Number', ['10', '9', '100'])).toEqual(['9', '10', '100'])
    expect(sortBy('Counter', ['12', '3'])).toEqual(['3', '12'])
    expect(sortBy('DateTime', ['01.10.2024', '15.03.2024', '02.05.2025'])).toEqual([
      '15.03.2024',
      '01.10.2024',
      '02.05.2025'
    ])
    expect(sortBy('Calculated', ['16', '8', '12'])).toEqual(['8', '12', '16'])
    expect(sortBy('Calculated', ['Høy', 'Lav'])).toEqual(['Høy', 'Lav'])
    expect(sectionCompareFor({ key: 'T', fieldName: 'T', data: { type: 'Text' } } as any)).toBe(
      undefined
    )
  })

  it('moves the rows without a value after the others, keeping the order of both', () => {
    const rows = [{ F: '2' }, { F: '' }, { F: '1' }, { F: null }]
    expect(blanksLast(rows, 'F')).toEqual([{ F: '2' }, { F: '1' }, { F: '' }, { F: null }])
  })
})
