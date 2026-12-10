import { getIdeaPhase, pickColumns } from './ideaFlow'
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
  it('is registration without an approved recommendation', () => {
    expect(getIdeaPhase({}, process)).toBe(IdeaPhase.Registration)
    expect(getIdeaPhase({ GtIdeaRecommendation: 'Under vurdering' }, process)).toBe(
      IdeaPhase.Registration
    )
  })

  it("is processing once the recommendation approves the idea, in the process's own words", () => {
    expect(getIdeaPhase({ GtIdeaRecommendation: 'Anbefalt' }, process)).toBe(IdeaPhase.Processing)
    expect(getIdeaPhase({ GtIdeaRecommendation: 'Godkjent' }, process)).toBe(IdeaPhase.Registration)
  })

  it('is approved for concept once the decision approves it', () => {
    expect(
      getIdeaPhase({ GtIdeaRecommendation: 'Anbefalt', GtIdeaDecision: 'Godkjent' }, process)
    ).toBe(IdeaPhase.ApprovedForConcept)
  })

  it('keeps an idea whose project data is synchronized in processing, as before', () => {
    expect(
      getIdeaPhase(
        { GtIdeaRecommendation: 'Anbefalt', GtIdeaDecision: 'Godkjent og synkronisert' },
        process
      )
    ).toBe(IdeaPhase.Processing)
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
