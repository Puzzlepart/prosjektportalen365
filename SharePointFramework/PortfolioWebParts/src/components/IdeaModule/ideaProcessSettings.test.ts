import { IdeaConfigurationModel } from 'models'
import {
  newProcessItem,
  savedProcess,
  settingsOf,
  toConfigurationItem
} from './ideaProcessSettings'

/** «Standard» as its row has it: texts a customer added kept beside the module's own. */
const STANDARD = new IdeaConfigurationModel({
  Id: 1,
  Title: 'Standard',
  GtIdeaRegistrationList: 'Ideer',
  GtDescription: JSON.stringify({
    registration: 'Når idéen anbefales godkjent, går den videre.',
    processing: 'Godkjente ideer kan få prosjektdata.',
    projectData: 'Fyll ut prosjektdataene.',
    startIntro: 'Våre ideer.',
    ownText: 'Kundens egen'
  }),
  GtIdeaRegistrationChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Godkjent for detaljering av idé' },
    consideration: { choice: 'Vurder', recommendation: 'Under vurdering' }
  }),
  GtIdeaProcessingChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Godkjent for konseptutredning' },
    later: { choice: 'Senere' }
  })
} as any)

describe('settingsOf', () => {
  it("gives the process's name, list, texts and choices, empty where the module's own texts are used", () => {
    expect(settingsOf(STANDARD)).toEqual({
      title: 'Standard',
      listTitle: 'Ideer',
      startHeading: '',
      startIntro: 'Våre ideer.',
      registrationText: 'Når idéen anbefales godkjent, går den videre.',
      processingText: 'Godkjente ideer kan få prosjektdata.',
      registration: [
        { key: 'approve', choice: 'Godkjenn', recommendation: 'Godkjent for detaljering av idé' },
        { key: 'consideration', choice: 'Vurder', recommendation: 'Under vurdering' }
      ],
      processing: [
        { key: 'approve', choice: 'Godkjenn', recommendation: 'Godkjent for konseptutredning' },
        { key: 'later', choice: 'Senere', recommendation: '' }
      ]
    })
  })
})

describe('toConfigurationItem', () => {
  it('writes the row: names trimmed, texts the settings do not edit kept, an empty start text left out', () => {
    const settings = {
      ...settingsOf(STANDARD),
      title: ' Innovasjon ',
      listTitle: ' Innovasjonsideer ',
      startHeading: 'Velkommen',
      startIntro: '  ',
      registration: [
        { key: 'approve', choice: 'Ja', recommendation: 'Godkjent for detaljering av idé' }
      ]
    }
    const item = toConfigurationItem(STANDARD, settings)
    expect([item.Title, item.GtIdeaRegistrationList]).toEqual(['Innovasjon', 'Innovasjonsideer'])
    expect(JSON.parse(item.GtDescription)).toEqual({
      registration: 'Når idéen anbefales godkjent, går den videre.',
      processing: 'Godkjente ideer kan få prosjektdata.',
      projectData: 'Fyll ut prosjektdataene.',
      ownText: 'Kundens egen',
      startHeading: 'Velkommen'
    })
    expect(JSON.parse(item.GtIdeaRegistrationChoices)).toEqual({
      approve: { choice: 'Ja', recommendation: 'Godkjent for detaljering av idé' }
    })
    expect(Object.keys(JSON.parse(item.GtIdeaProcessingChoices))).toEqual(['approve', 'later'])
    // The process the module keeps after the save reads the same.
    const saved = savedProcess(STANDARD, item)
    expect([saved.id, saved.title, saved.listTitle, saved.isMoved]).toEqual([
      1,
      'Innovasjon',
      'Innovasjonsideer',
      true
    ])
    expect(saved.registration).toEqual([
      { key: 'approve', choice: 'Ja', recommendation: 'Godkjent for detaljering av idé' }
    ])
  })
})

describe('newProcessItem', () => {
  it("makes a new process's row from another's texts and choices, with its own name and list (D43)", () => {
    const item = newProcessItem(STANDARD, ' Digitalisering ', 'Digitaliseringsideer')
    expect([item.Title, item.GtIdeaRegistrationList]).toEqual([
      'Digitalisering',
      'Digitaliseringsideer'
    ])
    expect(item.GtIdeaRegistrationChoices).toBe(
      toConfigurationItem(STANDARD, settingsOf(STANDARD)).GtIdeaRegistrationChoices
    )
    expect(JSON.parse(item.GtDescription).registration).toBe(
      'Når idéen anbefales godkjent, går den videre.'
    )
  })
})
