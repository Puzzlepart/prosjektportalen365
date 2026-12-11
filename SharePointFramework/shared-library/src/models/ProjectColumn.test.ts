import { ProjectColumn } from './ProjectColumn'

/**
 * A project column's widths, from the project columns list: its least width, 100 without one, and
 * the width the lists start it at (`GtColMaxWidth`, «Standard bredde»), none without one. Until
 * 1.15.0 the portfolio overview read only the least, and started every column there.
 */
describe('ProjectColumn', () => {
  it('takes its least width and the width it starts at from the list', () => {
    const column = new ProjectColumn({
      Title: 'Tittel',
      GtManagedProperty: 'Title',
      GtSortOrder: 10,
      GtColMinWidth: 250,
      GtColMaxWidth: 300
    })
    expect(column.minWidth).toBe(250)
    expect(column.maxWidth).toBe(300)
  })

  it('starts at its least width when the list gives no width to start at', () => {
    // SharePoint gives an empty number as null.
    const column = new ProjectColumn({
      Title: 'Fase',
      GtManagedProperty: 'GtProjectPhaseOWSCHCS',
      GtSortOrder: 40,
      GtColMinWidth: null,
      GtColMaxWidth: null
    })
    expect(column.minWidth).toBe(100)
    expect(column.maxWidth).toBeUndefined()
  })

  const PHASE_COLUMN = { Title: 'Fase', GtManagedProperty: 'Phase', GtSortOrder: 40 }

  it("reads the phase column's delivered order, with the decision points between the phases", () => {
    // The values of `Lists_ProjectColumns_Fields_GtFieldCustomSort_Value` in the two languages.
    const order = (GtFieldCustomSort: string) =>
      new ProjectColumn({ ...PHASE_COLUMN, GtFieldCustomSort }).data.customSorts
    expect(
      order(
        'Logisk rekkefølge(AllApps):BP1,Konsept,BP2,Planlegge,BP3,Gjennomføre,BP4,Avslutte,BP5,Realisere,BP6'
      )
    ).toEqual([
      {
        name: 'Logisk rekkefølge',
        iconName: 'AllApps',
        order: [
          'BP1',
          'Konsept',
          'BP2',
          'Planlegge',
          'BP3',
          'Gjennomføre',
          'BP4',
          'Avslutte',
          'BP5',
          'Realisere',
          'BP6'
        ]
      }
    ])
    const [english] = order(
      'Logical order (AllApps):DP1,Starting up,DP2,Initiating,DP3,Directing,DP4,Closing,DP5,Benefits realization,DP6'
    )
    expect(english.order).toHaveLength(11)
    expect(english.order.slice(0, 3)).toEqual(['DP1', 'Starting up', 'DP2'])
    expect(english.order[9]).toBe('Benefits realization')
  })

  it('has no order of its own without one in the list', () => {
    expect(new ProjectColumn(PHASE_COLUMN).data.customSorts).toEqual([])
  })
})
