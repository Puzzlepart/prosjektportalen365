import strings from 'PortfolioWebPartsStrings'
import resource from 'SharedResources'
import {
  canCreateProjectData,
  canEditIdea,
  canScoreIdea,
  canTakeStep,
  choiceVariant,
  getFormFieldNames,
  getIdeaPhase,
  getIdeaStage,
  getPhaseName,
  getStepChoices,
  hasProjectData,
  IDEA_PHASES,
  IDEA_STAGES,
  isFullyScored,
  pickColumns,
  PROCESSING_FORM_FIELDS,
  readScore,
  REGISTRATION_FIELDS
} from './ideaFlow'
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

describe('getIdeaStage', () => {
  const rejecting = {
    registration: [
      ...process.registration,
      { key: 'reject', choice: 'Avvis', recommendation: 'Avslått' }
    ],
    processing: [
      ...process.processing,
      { key: 'reject', choice: 'Avvis', recommendation: 'Ikke godkjent' }
    ]
  }
  const stageOf = (GtIdeaRecommendation?: string, GtIdeaDecision?: string, choices = rejecting) =>
    getIdeaStage({ GtIdeaRecommendation, GtIdeaDecision }, choices)

  it("is among the rejected when the recommendation or the decision rejects it, in the process's own words (D98)", () => {
    expect(stageOf('Avslått')).toBe('rejected')
    expect(stageOf('Anbefalt', 'Ikke godkjent')).toBe('rejected')
    // The phase it reached is still there, for what a processor may do with it.
    expect(getIdeaPhase({ GtIdeaRecommendation: 'Avslått' }, rejecting)).toBe(
      IdeaPhase.Registration
    )
    expect(
      getIdeaPhase({ GtIdeaRecommendation: 'Anbefalt', GtIdeaDecision: 'Ikke godkjent' }, rejecting)
    ).toBe(IdeaPhase.Processing)
  })

  it('is its phase otherwise, also for an idea given a new recommendation or decision', () => {
    expect(stageOf()).toBe(IdeaPhase.Registration)
    expect(stageOf('Under vurdering')).toBe(IdeaPhase.Registration)
    expect(stageOf('Anbefalt')).toBe(IdeaPhase.Processing)
    expect(stageOf('Avslått', 'Godkjent')).toBe(IdeaPhase.ApprovedForConcept)
    expect(stageOf('Anbefalt', resource.Choice_GtIdeaDecision_ApprovedSync)).toBe(
      IdeaPhase.Provisioned
    )
  })

  it('rejects nothing in a process without a choice that does', () => {
    expect(stageOf(undefined, undefined, process)).toBe(IdeaPhase.Registration)
    expect(stageOf('Avslått', undefined, process)).toBe(IdeaPhase.Registration)
  })
})

describe('getPhaseName', () => {
  it('names the phases as D36 does, in the order an idea goes through them, and the rejected last (D98)', () => {
    expect(IDEA_STAGES.map(getPhaseName)).toEqual([
      strings.Idea.RegistrationPhaseTitle,
      strings.Idea.ProcessingPhaseTitle,
      strings.Idea.ApprovedPhaseTitle,
      strings.Idea.ProvisionedPhaseTitle,
      strings.Idea.RejectedPhaseTitle
    ])
    expect(IDEA_STAGES.map(getPhaseName)).toEqual([
      'Registrert',
      'I behandling',
      'Godkjent',
      'Prosjekt opprettet',
      'Avvist'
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

describe('canEditIdea', () => {
  it('lets a processor edit any idea, and whoever registered it until it is recommended (D19)', () => {
    const own = { AuthorId: 7 }
    expect(canEditIdea(own, false, 7)).toBe(true)
    expect(canEditIdea({ ...own, GtIdeaRecommendation: 'Under vurdering' }, false, 7)).toBe(false)
    expect(canEditIdea({ AuthorId: 3 }, false, 7)).toBe(false)
    expect(canEditIdea({ AuthorId: 3, GtIdeaRecommendation: 'Anbefalt' }, true, 7)).toBe(true)
    expect(canEditIdea(own, false, undefined)).toBe(false)
  })
})

describe('getFormFieldNames', () => {
  it("gives the registration's fields, and a processor the processing's too once the idea is in processing (D37)", () => {
    expect(getFormFieldNames(undefined, true)).toEqual(REGISTRATION_FIELDS)
    expect(getFormFieldNames(IdeaPhase.Registration, true)).toEqual(REGISTRATION_FIELDS)
    expect(getFormFieldNames(IdeaPhase.Processing, false)).toEqual(REGISTRATION_FIELDS)
    expect(getFormFieldNames(IdeaPhase.ApprovedForConcept, true)).toEqual([
      ...REGISTRATION_FIELDS,
      ...PROCESSING_FORM_FIELDS
    ])
    // Never the scoring, which has its drawer, nor the link to the project data.
    expect(PROCESSING_FORM_FIELDS).not.toContain('GtIdeaStrategicValue')
    expect(PROCESSING_FORM_FIELDS).not.toContain('GtIdeaProjectData')
  })
})

describe('getStepChoices', () => {
  it("gives a step the process's choices that have a value to write, in their order", () => {
    const withHandMade = {
      ...process,
      registration: [
        ...process.registration,
        { key: 'later', choice: 'Senere' },
        { key: 'empty', choice: '', recommendation: 'Tom' }
      ]
    }
    expect(getStepChoices(withHandMade, 'recommendation').map(({ key }) => key)).toEqual([
      'approve',
      'consideration'
    ])
    expect(getStepChoices(withHandMade, 'decision').map(({ key }) => key)).toEqual(['approve'])
  })
})

describe('canTakeStep', () => {
  it('lets a processor recommend a registered idea and decide one in processing, and no one else (D3, D36)', () => {
    const steps = ['recommendation', 'decision'] as const
    const allowed = (isProcessor: boolean) =>
      IDEA_PHASES.map((phase) => steps.filter((step) => canTakeStep(step, phase, isProcessor)))
    expect(allowed(true)).toEqual([['recommendation'], ['decision'], [], []])
    expect(allowed(false)).toEqual([[], [], [], []])
  })
})

describe('canScoreIdea', () => {
  it('lets a processor score an idea once it is in processing, and no one else (R5)', () => {
    const allowed = (isProcessor: boolean) =>
      IDEA_PHASES.map((phase) => canScoreIdea(phase, isProcessor))
    expect(allowed(true)).toEqual([false, true, true, true])
    expect(allowed(false)).toEqual([false, false, false, false])
  })
})

describe('canCreateProjectData', () => {
  it('lets a processor create the project data of an approved idea once', () => {
    const create = (item: Record<string, any>, phase: IdeaPhase, isProcessor = true) =>
      canCreateProjectData(item, phase, isProcessor)
    expect(create({}, IdeaPhase.ApprovedForConcept)).toBe(true)
    expect(create({}, IdeaPhase.Provisioned)).toBe(true)
    expect(create({}, IdeaPhase.Processing)).toBe(false)
    expect(create({ GtIdeaProjectDataId: 21 }, IdeaPhase.ApprovedForConcept)).toBe(false)
    expect(create({}, IdeaPhase.ApprovedForConcept, false)).toBe(false)
    expect([hasProjectData({ GtIdeaProjectDataId: 21 }), hasProjectData({})]).toEqual([true, false])
  })
})

describe('choiceVariant', () => {
  it("counts the configured choices by their keys, and a customer's own as other", () => {
    expect(['approve', 'consideration', 'reject', 'later', undefined].map(choiceVariant)).toEqual([
      'approve',
      'consider',
      'reject',
      'other',
      'other'
    ])
  })
})

describe('readScore', () => {
  it('reads a score as a number, whether SharePoint sends a number or text, and nothing else', () => {
    expect([17, '17', '16.5', 'float;#22.0000000', '', 'ikke', null, NaN].map(readScore)).toEqual([
      17,
      17,
      16.5,
      22,
      undefined,
      undefined,
      undefined,
      undefined
    ])
  })
})
