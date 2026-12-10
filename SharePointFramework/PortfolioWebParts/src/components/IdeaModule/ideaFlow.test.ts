import strings from 'PortfolioWebPartsStrings'
import resource from 'SharedResources'
import { getIdeaPhase, getPhaseName, IDEA_PHASES, isFullyScored, pickColumns } from './ideaFlow'
import { IdeaPhase } from './types'

/** A process's choices: what approves a recommendation and a decision, in its own words. */
const process = {
  registration: [
    { key: 'approve', choice: 'Godkjenn', recommendation: 'Anbefalt' },
    { key: 'consideration', choice: 'Vurder', recommendation: 'Under vurdering' }
  ],
  processing: [{ key: 'approve', choice: 'Godkjenn', recommendation: 'Godkjent' }]
}

describe('getIdeaPhase', () => {
  it('is registered without an approved recommendation', () => {
    expect(getIdeaPhase({}, process)).toBe(IdeaPhase.Registration)
    expect(getIdeaPhase({ GtIdeaRecommendation: 'Under vurdering' }, process)).toBe(
      IdeaPhase.Registration
    )
  })

  it("is in processing once the recommendation approves the idea, in the process's own words", () => {
    expect(getIdeaPhase({ GtIdeaRecommendation: 'Anbefalt' }, process)).toBe(IdeaPhase.Processing)
    expect(getIdeaPhase({ GtIdeaRecommendation: 'Godkjent' }, process)).toBe(IdeaPhase.Registration)
  })

  it('is approved once the decision approves it', () => {
    expect(
      getIdeaPhase({ GtIdeaRecommendation: 'Anbefalt', GtIdeaDecision: 'Godkjent' }, process)
    ).toBe(IdeaPhase.ApprovedForConcept)
  })

  it('has a project created once the project setup has synchronized its project data (D36)', () => {
    expect(
      getIdeaPhase(
        {
          GtIdeaRecommendation: 'Anbefalt',
          GtIdeaDecision: resource.Choice_GtIdeaDecision_ApprovedSync
        },
        process
      )
    ).toBe(IdeaPhase.Provisioned)
  })
})

describe('getPhaseName', () => {
  it('names the phases as D36 does, in the order an idea goes through them', () => {
    expect(IDEA_PHASES.map(getPhaseName)).toEqual([
      strings.Idea.RegistrationPhaseTitle,
      strings.Idea.ProcessingPhaseTitle,
      strings.Idea.ApprovedPhaseTitle,
      strings.Idea.ProvisionedPhaseTitle
    ])
    expect(IDEA_PHASES.map(getPhaseName)).toEqual([
      'Registrert',
      'I behandling',
      'Godkjent',
      'Prosjekt opprettet'
    ])
  })
})

describe('isFullyScored', () => {
  const scored = {
    GtIdeaStrategicValue: '4 - Stor',
    GtIdeaQualityBenefit: '3 - Middels',
    GtIdeaEconomicBenefit: '2 - Liten',
    GtIdeaOperationalNeed: '5 - Kritisk',
    GtIdeaRisk: '1 - Lav'
  }

  it('is true when all five criteria are set, and false when one is not (D12)', () => {
    expect(isFullyScored(scored)).toBe(true)
    expect(isFullyScored({ ...scored, GtIdeaRisk: null })).toBe(false)
    expect(isFullyScored({})).toBe(false)
  })
})

describe('pickColumns', () => {
  const columns: any[] = [
    { key: 'GtIdeaIssue', fieldName: 'GtIdeaIssue', name: 'Problemstilling' },
    { key: 'Title', fieldName: 'Title', name: 'Tittel' },
    { key: 'GtIdeaBackground', fieldName: 'GtIdeaBackground', name: 'Bakgrunn' }
  ]

  it("gives the list's columns in the fields' order, without the hidden ones or those the list lacks", () => {
    expect(
      pickColumns(
        columns,
        ['Title', 'GtIdeaBackground', 'GtIdeaReporter', 'GtIdeaIssue'],
        ['Title']
      )
    ).toEqual([columns[2], columns[0]])
  })
})
