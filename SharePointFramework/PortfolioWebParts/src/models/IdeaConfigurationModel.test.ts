import { IdeaConfigurationModel } from './IdeaConfigurationModel'

/**
 * A row of Idékonfigurasjon as SharePoint gives it: the seed row «Standard» of a fresh
 * installation, with the given values in place of its own.
 *
 * @param values The values that differ
 */
function row(values: Record<string, any> = {}): any {
  return {
    Id: 1,
    Title: 'Standard',
    GtDescription: JSON.stringify({
      registration: 'Velg anbefaling',
      processing: 'Velg beslutning',
      projectData: 'Opprett prosjektdata'
    }),
    GtIdeaRegistrationList: 'Ideer',
    GtIdeaProcessingList: null,
    GtIdeaRegistrationChoices: JSON.stringify({
      approve: { choice: 'Godkjenn', recommendation: 'Godkjent' },
      reject: { choice: 'Avvis', recommendation: 'Avvist' }
    }),
    GtIdeaProcessingChoices: JSON.stringify({
      approve: { choice: 'Godkjenn', recommendation: 'Godkjent for konseptutredning' }
    }),
    ...values
  }
}

describe('IdeaConfigurationModel', () => {
  it('is a process on one list when its row names only the idea list', () => {
    const process = new IdeaConfigurationModel(row())
    expect(process.id).toBe(1)
    expect(process.title).toBe('Standard')
    expect(process.isMoved).toBe(true)
    expect(process.listTitle).toBe('Ideer')
    expect(process.description.processing).toBe('Velg beslutning')
    expect(process.registration).toEqual([
      { key: 'approve', choice: 'Godkjenn', recommendation: 'Godkjent' },
      { key: 'reject', choice: 'Avvis', recommendation: 'Avvist' }
    ])
    expect(process.processing).toEqual([
      { key: 'approve', choice: 'Godkjenn', recommendation: 'Godkjent for konseptutredning' }
    ])
  })

  it('is a pair not moved yet when its row names a processing list too (D24)', () => {
    const process = new IdeaConfigurationModel(
      row({ GtIdeaRegistrationList: 'Idéregistrering', GtIdeaProcessingList: 'Idébehandling' })
    )
    expect(process.isMoved).toBe(false)
    expect(process.listTitle).toBe('Idéregistrering')
    expect(process.processingList).toBe('Idébehandling')
  })

  it('takes an empty or blank processing list for none', () => {
    expect(new IdeaConfigurationModel(row({ GtIdeaProcessingList: '' })).isMoved).toBe(true)
    expect(new IdeaConfigurationModel(row({ GtIdeaProcessingList: '  ' })).isMoved).toBe(true)
  })

  it('reads a field that is not valid JSON as empty, so one row written by hand keeps the others showing', () => {
    const process = new IdeaConfigurationModel(
      row({ GtDescription: '{ ikke json', GtIdeaRegistrationChoices: 'Godkjent;Avvist' })
    )
    expect(process.description).toEqual({ registration: '', processing: '', projectData: '' })
    expect(process.registration).toEqual([])
    expect(process.processing).toHaveLength(1)
  })
})
