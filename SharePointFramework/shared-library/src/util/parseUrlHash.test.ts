import { parseUrlHash } from './parseUrlHash'

/**
 * The page fragment as a map: whole numbers as numbers (the report and view ids), and any other
 * value as its text (the portfolio overview's `groupBy`, the idea module's view).
 */
describe('parseUrlHash', () => {
  afterEach(() => {
    window.location.hash = ''
  })

  it('reads a whole number as a number and any other value as its text', () => {
    window.location.hash = '#viewId=12&groupBy=GtProjectServiceArea&view=recommend&offset=-3'
    const hash = parseUrlHash()
    expect(hash.get('viewId')).toBe(12)
    expect(hash.get('groupBy')).toBe('GtProjectServiceArea')
    expect(hash.get('view')).toBe('recommend')
    expect(hash.get('offset')).toBe(-3)
  })

  it('keeps a value that only starts with a number as its text', () => {
    window.location.hash = '#ideaId=3abc'
    expect(parseUrlHash().get('ideaId')).toBe('3abc')
  })

  it('leaves out entries without a value, and gives an empty map without a fragment', () => {
    window.location.hash = '#selectedReport=&process=2'
    expect([...parseUrlHash().entries()]).toEqual([['process', 2]])
    window.location.hash = ''
    expect(parseUrlHash().size).toBe(0)
  })

  it('lowercases the whole fragment when asked', () => {
    window.location.hash = '#GroupBy=GtStatus'
    expect(parseUrlHash(true).get('groupby')).toBe('gtstatus')
  })
})
