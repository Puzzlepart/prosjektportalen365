import {
  getAvailableViews,
  getLatestIdeas,
  IDEA_VIEWS,
  isIdeaViewKey,
  isOwnIdea
} from './ideaViews'
import { IdeaViewKey } from './types'

/** A process's choices, in its own words. */
const process = {
  registration: [
    { key: 'approve', choice: 'Godkjenn', recommendation: 'Anbefalt' },
    { key: 'consideration', choice: 'Vurder', recommendation: 'Under vurdering' },
    { key: 'reject', choice: 'Avvis', recommendation: 'Avvist' }
  ],
  processing: [
    { key: 'approve', choice: 'Godkjenn', recommendation: 'Godkjent' },
    { key: 'consideration', choice: 'Vurder', recommendation: 'Til vurdering' },
    { key: 'reject', choice: 'Avvis', recommendation: 'Ikke godkjent' }
  ]
}

const SCORED = {
  GtIdeaStrategicValue: '4',
  GtIdeaQualityBenefit: '3',
  GtIdeaEconomicBenefit: '2',
  GtIdeaOperationalNeed: '5',
  GtIdeaRisk: '1'
}

/** Ideas in every state the views tell apart, by a name each. */
const IDEAS: Record<string, Record<string, any>> = {
  new: { Id: 1, AuthorId: 7 },
  considered: { Id: 2, GtIdeaRecommendation: 'Under vurdering', GtIdeaReporterId: 7 },
  rejected: { Id: 3, GtIdeaRecommendation: 'Avvist' },
  recommended: { Id: 4, GtIdeaRecommendation: 'Anbefalt', GtIdeaOwnerId: 7 },
  scoredRecommended: { Id: 5, GtIdeaRecommendation: 'Anbefalt', ...SCORED },
  decisionConsidered: {
    Id: 6,
    GtIdeaRecommendation: 'Anbefalt',
    GtIdeaDecision: 'Til vurdering',
    ...SCORED
  },
  decisionRejected: { Id: 7, GtIdeaRecommendation: 'Anbefalt', GtIdeaDecision: 'Ikke godkjent' },
  approved: { Id: 8, GtIdeaRecommendation: 'Anbefalt', GtIdeaDecision: 'Godkjent' },
  approvedWithData: {
    Id: 9,
    GtIdeaRecommendation: 'Anbefalt',
    GtIdeaDecision: 'Godkjent',
    GtIdeaProjectDataId: 3
  }
}

/**
 * The names of the ideas a view holds, for the user with id 7.
 *
 * @param key The view
 */
function ideasIn(key: IdeaViewKey) {
  const view = IDEA_VIEWS.find((v) => v.key === key)
  return Object.keys(IDEAS).filter((name) => view.includes(IDEAS[name], { process, userId: 7 }))
}

describe('the views of the ideas', () => {
  it('give «Mine ideer» what the user registered, reported or owns', () => {
    expect(ideasIn('mine')).toEqual(['new', 'considered', 'recommended'])
  })

  it('give «Alle ideer» every idea', () => {
    expect(ideasIn('all')).toEqual(Object.keys(IDEAS))
  })

  it('give «Til anbefaling» the ideas without a recommendation and those under consideration (D20)', () => {
    expect(ideasIn('recommend')).toEqual(['new', 'considered'])
  })

  it('give «Til vurdering» the ideas in processing not scored on all five criteria, without the rejected (D98)', () => {
    expect(ideasIn('score')).toEqual(['recommended'])
  })

  it('give «Til beslutning» the recommended ideas without a decision and those under consideration (D20)', () => {
    expect(ideasIn('decide')).toEqual(['recommended', 'scoredRecommended', 'decisionConsidered'])
  })

  it('give «Klar for prosjektdata» the approved ideas without project data', () => {
    expect(ideasIn('projectData')).toEqual(['approved'])
  })

  it('give the queues to processors only (D34)', () => {
    expect(getAvailableViews(false).map((view) => view.key)).toEqual(['mine', 'all'])
    expect(getAvailableViews(true).map((view) => view.key)).toEqual([
      'mine',
      'all',
      'recommend',
      'score',
      'decide',
      'projectData'
    ])
  })

  it('know their keys, and nothing else, from an address', () => {
    expect(isIdeaViewKey('recommend')).toBe(true)
    expect(isIdeaViewKey('viewId')).toBe(false)
    expect(isIdeaViewKey(3)).toBe(false)
  })
})

describe('isOwnIdea', () => {
  it('reads a person field for one or several persons, and nobody owns an idea without a user id', () => {
    expect(isOwnIdea({ GtIdeaOwnerId: [3, 7] }, 7)).toBe(true)
    expect(isOwnIdea({ GtIdeaOwnerId: { results: [7] } }, 7)).toBe(true)
    expect(isOwnIdea({ AuthorId: 3 }, 7)).toBe(false)
    expect(isOwnIdea({ AuthorId: 7 }, undefined)).toBe(false)
  })
})

describe('getLatestIdeas', () => {
  it('gives the five changed last, the last one first, and leaves the list as it was (D92)', () => {
    const ideas = [
      { Id: 1, Modified: '2026-12-01T08:00:00Z' },
      { Id: 2, Modified: '2026-12-09T08:00:00Z' },
      { Id: 3, Modified: '2026-12-10T07:59:00Z' },
      { Id: 4, Modified: '2026-12-10T08:00:00Z' },
      { Id: 5 },
      { Id: 6, Modified: '2026-12-02T08:00:00Z' },
      { Id: 7, Modified: '2026-12-02T08:00:00Z' }
    ]
    expect(getLatestIdeas(ideas).map(({ Id }) => Id)).toEqual([4, 3, 2, 7, 6])
    expect(ideas.map(({ Id }) => Id)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(getLatestIdeas([])).toEqual([])
  })
})
