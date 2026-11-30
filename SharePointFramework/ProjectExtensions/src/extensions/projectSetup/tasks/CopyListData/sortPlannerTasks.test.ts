import { sortPlannerTasks } from './sortPlannerTasks'

function task(GtCategory: string, GtSortOrder: number) {
  return { GtCategory, GtSortOrder }
}

describe('sortPlannerTasks', () => {
  it('orders the buckets by their lowest sort order, not by name', () => {
    const sorted = sortPlannerTasks([
      task('Overlevering til drift', 400),
      task('Gjennomføring', 300),
      task('Konkretisering', 200),
      task('Tidlig fase', 100)
    ])
    expect(sorted.map((item) => item.GtCategory)).toEqual([
      'Tidlig fase',
      'Konkretisering',
      'Gjennomføring',
      'Overlevering til drift'
    ])
  })

  it('keeps the tasks of a bucket together, by sort order', () => {
    const sorted = sortPlannerTasks([
      task('Konsept', 30),
      task('Idé', 20),
      task('Konsept', 25),
      task('Idé', 10)
    ])
    expect(sorted).toEqual([
      task('Idé', 10),
      task('Idé', 20),
      task('Konsept', 25),
      task('Konsept', 30)
    ])
  })

  it('orders buckets with the same lowest sort order by name', () => {
    const sorted = sortPlannerTasks([task('Konsept', 1), task('Idé', 1), task('Konsept', 2)])
    expect(sorted.map((item) => item.GtCategory)).toEqual(['Idé', 'Konsept', 'Konsept'])
  })

  it('leaves the rows it was given as they were', () => {
    const items = [task('Konsept', 2), task('Idé', 1)]
    sortPlannerTasks(items)
    expect(items).toEqual([task('Konsept', 2), task('Idé', 1)])
  })
})
