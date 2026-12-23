import { sortAlphabetically } from './sortAlphabetically'

/**
 * The text sort of every list (`sortItems`) and of the project list's cards: Norwegian order,
 * with Æ, Ø and Å after Z in that order, ignoring case, both ways; other values as they compare.
 */
const sorted = (titles: string[], ascending: boolean) =>
  titles
    .map((Title) => ({ Title }))
    .sort((a, b) => sortAlphabetically(a, b, ascending, 'Title'))
    .map((item) => item.Title)

describe('sortAlphabetically', () => {
  it('puts Æ, Ø and Å after Z, in that order, ignoring case', () => {
    expect(sorted(['Åpning', 'ærlig', 'Zulu', 'Østfold', 'alfa'], true)).toEqual([
      'alfa',
      'Zulu',
      'ærlig',
      'Østfold',
      'Åpning'
    ])
  })

  it('sorts descending the other way', () => {
    expect(sorted(['Åpning', 'ærlig', 'Zulu', 'Østfold', 'alfa'], false)).toEqual([
      'Åpning',
      'Østfold',
      'ærlig',
      'Zulu',
      'alfa'
    ])
  })

  it('compares other values as they compare', () => {
    const numbers = [{ n: 3 }, { n: 1 }, { n: 2 }]
    expect(numbers.sort((a, b) => sortAlphabetically(a, b, true, 'n')).map((x) => x.n)).toEqual([
      1, 2, 3
    ])
  })
})
