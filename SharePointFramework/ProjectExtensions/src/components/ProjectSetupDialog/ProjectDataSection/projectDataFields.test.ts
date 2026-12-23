import { PROJECT_DATA_HIDDEN_FIELDS, shownProjectDataFields } from './projectDataFields'

/** Which of the row's fields the «Prosjektdata» tab shows. */
function field(internalName: string, overrides: Record<string, any> = {}): any {
  return { internalName, type: 'Text', isEmpty: false, isVisible: () => true, ...overrides }
}

describe('shownProjectDataFields', () => {
  it('shows the fields the form lets the user fill in, which have a value', () => {
    const shown = shownProjectDataFields([
      field('Title'),
      field('GtProjectGoals', { type: 'Note' }),
      field('GtProjectManager', { type: 'User' }),
      field('GtProjectNumber', { isEmpty: true }),
      field('GtProjectPhaseText', { isVisible: () => false }),
      field('Attachments', { type: 'Attachments' }),
      field('ContentType', { type: 'Computed' })
    ])
    expect(shown.map(({ internalName }) => internalName)).toEqual([
      'Title',
      'GtProjectGoals',
      'GtProjectManager'
    ])
  })

  it("leaves out the site's address, which ties the row to the site being set up", () => {
    expect(PROJECT_DATA_HIDDEN_FIELDS).toContain('GtSiteUrl')
    expect(shownProjectDataFields([field('GtSiteUrl'), field('Title')])).toHaveLength(1)
  })
})
