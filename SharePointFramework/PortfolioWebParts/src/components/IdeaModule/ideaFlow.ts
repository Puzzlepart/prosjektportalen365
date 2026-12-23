import { IListColumn } from 'pp365-shared-library'
import { IdeaConfigurationModel } from 'models'
import * as strings from 'PortfolioWebPartsStrings'
import resource from 'SharedResources'
import { IdeaPhase, IdeaStage, IdeaStep } from './types'

/** The registration's fields, in the order of the content type «Idé». */
export const REGISTRATION_FIELDS = [
  'Title',
  'GtIdeaBackground',
  'GtIdeaIssue',
  'GtIdeaPossibleGains',
  'GtIdeaAffectedParties',
  'GtIdeaSolutionProposals',
  'GtIdeaExecutionPlan',
  'GtIdeaCriticalSuccessFactors',
  'GtIdeaResourceRequirements',
  'GtIdeaOtherComments',
  'GtIdeaReporter'
]

/** The recommendation's fields. */
export const RECOMMENDATION_FIELDS = ['GtIdeaRecommendation', 'GtIdeaRecommendationComment']

/**
 * The processing's fields, the scoring and the link to the project data: what the old processing
 * list held besides the decision, in the order of the content type «Idé».
 */
export const PROCESSING_FIELDS = [
  'GtIdeaOwner',
  'GtIdeaSolutionDescription',
  'GtIdeaExpectedGain',
  'GtIdeaExecutionPlanApproach',
  'GtIdeaExecutionResourceNeeds',
  'GtIdeaExecutionSuccessFactors',
  'GtIdeaReference',
  'GtIdeaStrategicValue',
  'GtIdeaStrategicNumber',
  'GtIdeaQualityBenefit',
  'GtIdeaQualityNumber',
  'GtIdeaEconomicBenefit',
  'GtIdeaEconomicNumber',
  'GtIdeaOperationalNeed',
  'GtIdeaOperationalNumber',
  'GtIdeaRisk',
  'GtIdeaRiskNumber',
  'GtIdeaManualScore',
  'GtIdeaManualComment',
  'GtIdeaScore',
  'GtIdeaPriority',
  'GtIdeaProjectData'
]

/**
 * The scoring's fields: the five criteria and their numbers, the adjustment and its comment, the
 * score and the priority. The idea page shows them in its section «Vurdering», not among the
 * processing's fields, and the drawer «Vurder idé» edits them (R5).
 */
export const SCORING_FIELDS = [
  'GtIdeaStrategicValue',
  'GtIdeaStrategicNumber',
  'GtIdeaQualityBenefit',
  'GtIdeaQualityNumber',
  'GtIdeaEconomicBenefit',
  'GtIdeaEconomicNumber',
  'GtIdeaOperationalNeed',
  'GtIdeaOperationalNumber',
  'GtIdeaRisk',
  'GtIdeaRiskNumber',
  'GtIdeaManualScore',
  'GtIdeaManualComment',
  'GtIdeaScore',
  'GtIdeaPriority'
]

/** The five criteria's numbers, as the list computes them: the Excel export has them. */
export const SCORING_NUMBER_FIELDS = [
  'GtIdeaStrategicNumber',
  'GtIdeaQualityNumber',
  'GtIdeaEconomicNumber',
  'GtIdeaOperationalNumber',
  'GtIdeaRiskNumber'
]

/** The decision's fields. */
export const DECISION_FIELDS = ['GtIdeaDecision', 'GtIdeaDecisionComment']

/**
 * The processing's fields a processor fills in through «Rediger» (D37): not the scoring, which
 * has its drawer, nor the link to the project data.
 */
export const PROCESSING_FORM_FIELDS = [
  'GtIdeaOwner',
  'GtIdeaSolutionDescription',
  'GtIdeaExpectedGain',
  'GtIdeaExecutionPlanApproach',
  'GtIdeaExecutionResourceNeeds',
  'GtIdeaExecutionSuccessFactors',
  'GtIdeaReference'
]

/**
 * Every field the module shows, and those a view of the list may add: the list read gives each a
 * column even where the list's forms hide it (the recommendation, the decision and their comments,
 * which the dialogs set) or it is read-only (the score, the priority, `Created`).
 */
export const IDEA_FIELDS = [
  ...REGISTRATION_FIELDS,
  ...RECOMMENDATION_FIELDS,
  ...PROCESSING_FIELDS,
  ...DECISION_FIELDS,
  'Created',
  'Modified',
  'Author',
  'Editor'
]

/**
 * The five criteria of the scoring, the choice fields the priority's formula checks: an idea is
 * fully scored when all five are set (D12).
 */
export const SCORING_CRITERIA = [
  'GtIdeaStrategicValue',
  'GtIdeaQualityBenefit',
  'GtIdeaEconomicBenefit',
  'GtIdeaOperationalNeed',
  'GtIdeaRisk'
]

/** The phases in the order an idea goes through them. */
export const IDEA_PHASES = [
  IdeaPhase.Registration,
  IdeaPhase.Processing,
  IdeaPhase.ApprovedForConcept,
  IdeaPhase.Provisioned
]

/** Where an idea may be shown: the phases in their order, and the rejected last (D98). */
export const IDEA_STAGES: IdeaStage[] = [...IDEA_PHASES, 'rejected']

/** A process's choices of one of the two steps. */
type Choices = IdeaConfigurationModel['registration']

/**
 * The value a choice of the process writes to the recommendation or the decision, in the
 * process's own words.
 *
 * @param choices The step's choices
 * @param key The choice: `approve`, `consideration` or `reject`
 */
export function choiceValue(choices: Choices, key: string): string | undefined {
  return choices.find((choice) => choice.key === key)?.recommendation
}

/**
 * Where an idea is in the flow, read from its recommendation and decision (D36): without an
 * approved recommendation it is registered, with one it is in processing, with an approved
 * decision it is approved, and once the project setup has synchronized its project data
 * («Godkjent og synkronisert») a project is created. What approves is the process's own choices.
 *
 * @param item The idea's row
 * @param process The idea's process
 */
export function getIdeaPhase(
  item: Record<string, any>,
  process: Pick<IdeaConfigurationModel, 'registration' | 'processing'>
): IdeaPhase {
  if (item.GtIdeaDecision && item.GtIdeaDecision === resource.Choice_GtIdeaDecision_ApprovedSync) {
    return IdeaPhase.Provisioned
  }
  const approvedDecision = choiceValue(process.processing, 'approve')
  if (approvedDecision && item.GtIdeaDecision === approvedDecision) {
    return IdeaPhase.ApprovedForConcept
  }
  const approvedRecommendation = choiceValue(process.registration, 'approve')
  if (approvedRecommendation && item.GtIdeaRecommendation === approvedRecommendation) {
    return IdeaPhase.Processing
  }
  return IdeaPhase.Registration
}

/**
 * Where the module shows an idea (D98): among the rejected when the step that counts in its phase
 * rejects it, the recommendation while it is registered and the decision while it is in
 * processing, else in its phase. What the user may do follows the phase (`getIdeaPhase`), so a
 * processor can still set the recommendation or the decision anew.
 *
 * @param item The idea's row
 * @param process The idea's process
 */
export function getIdeaStage(
  item: Record<string, any>,
  process: Pick<IdeaConfigurationModel, 'registration' | 'processing'>
): IdeaStage {
  const phase = getIdeaPhase(item, process)
  const isRejectedBy = (choices: Choices, value: unknown) =>
    !!value && value === choiceValue(choices, 'reject')
  if (phase === IdeaPhase.Registration) {
    return isRejectedBy(process.registration, item.GtIdeaRecommendation) ? 'rejected' : phase
  }
  if (phase === IdeaPhase.Processing) {
    return isRejectedBy(process.processing, item.GtIdeaDecision) ? 'rejected' : phase
  }
  return phase
}

/**
 * The name of a phase, or of the rejected, as the phase bar, the menu, the overview's groups and
 * the start page show it.
 *
 * @param stage The phase, or `rejected`
 */
export function getPhaseName(stage: IdeaStage): string {
  switch (stage) {
    case 'rejected':
      return strings.Idea.RejectedPhaseTitle
    case IdeaPhase.Processing:
      return strings.Idea.ProcessingPhaseTitle
    case IdeaPhase.ApprovedForConcept:
      return strings.Idea.ApprovedPhaseTitle
    case IdeaPhase.Provisioned:
      return strings.Idea.ProvisionedPhaseTitle
    default:
      return strings.Idea.RegistrationPhaseTitle
  }
}

/**
 * Whether all five criteria of the scoring are set (D12).
 *
 * @param item The idea's row
 */
export function isFullyScored(item: Record<string, any>): boolean {
  return SCORING_CRITERIA.every((fieldName) => !!item[fieldName])
}

/**
 * The list's columns for the given fields, in the fields' order, leaving out the hidden ones and
 * those the list does not show.
 *
 * @param columns The list's columns, as the shared list read gives them
 * @param fieldNames The fields' internal names
 * @param hiddenFieldNames Internal names to leave out
 */
export function pickColumns(
  columns: IListColumn[],
  fieldNames: string[],
  hiddenFieldNames: string[] = []
): IListColumn[] {
  return fieldNames
    .filter((name) => !hiddenFieldNames.includes(name))
    .map((name) => columns.find((column) => column.fieldName === name))
    .filter(Boolean)
}

/**
 * Whether the user may edit an idea in the module (D19): a processor always, and whoever
 * registered it until it has a recommendation.
 *
 * @param item The idea's row
 * @param isProcessor Whether the user can edit every idea in the list (D34)
 * @param userId The user's id on the hub
 */
export function canEditIdea(
  item: Record<string, any>,
  isProcessor: boolean,
  userId?: number
): boolean {
  if (isProcessor) return true
  return !!userId && item.AuthorId === userId && !item.GtIdeaRecommendation
}

/**
 * The fields of the idea form: the registration's, and for a processor once the idea is in
 * processing or later the processing's too (D37).
 *
 * @param phase The idea's phase; none for a new idea
 * @param isProcessor Whether the user can edit every idea in the list (D34)
 */
export function getFormFieldNames(phase: IdeaPhase | undefined, isProcessor: boolean): string[] {
  const inProcessing = phase !== undefined && phase !== IdeaPhase.Registration
  return inProcessing && isProcessor
    ? [...REGISTRATION_FIELDS, ...PROCESSING_FORM_FIELDS]
    : REGISTRATION_FIELDS
}

/**
 * The choices a step offers: the process's own, those with a value to write. A choice written by
 * hand without one would leave the field as it was.
 *
 * @param process The idea's process
 * @param step The recommendation or the decision
 */
export function getStepChoices(
  process: Pick<IdeaConfigurationModel, 'registration' | 'processing'>,
  step: IdeaStep
): Choices {
  const choices = step === 'recommendation' ? process.registration : process.processing
  return choices.filter((choice) => !!choice.choice && !!choice.recommendation)
}

/**
 * Whether a processor may take a step on an idea, as the old commands allowed: the recommendation
 * while the idea is registered, so until it is approved, and the decision while it is in
 * processing, so after an approved recommendation and until it is approved itself (D3, D36).
 *
 * @param step The recommendation or the decision
 * @param phase The idea's phase
 * @param isProcessor Whether the user can edit every idea in the list (D34)
 */
export function canTakeStep(step: IdeaStep, phase: IdeaPhase, isProcessor: boolean): boolean {
  if (!isProcessor) return false
  return step === 'recommendation'
    ? phase === IdeaPhase.Registration
    : phase === IdeaPhase.Processing
}

/**
 * Whether a processor may score an idea: once it is in processing, and later (R5). The idea page's
 * button and the score in the overview follow it alike.
 *
 * @param phase The idea's phase
 * @param isProcessor Whether the user can edit every idea in the list (D34)
 */
export function canScoreIdea(phase: IdeaPhase, isProcessor: boolean): boolean {
  return isProcessor && phase !== IdeaPhase.Registration
}

/**
 * Whether the idea is linked to its row in Prosjektdata.
 *
 * @param item The idea's row
 */
export function hasProjectData(item: Record<string, any>): boolean {
  return !!item.GtIdeaProjectDataId
}

/**
 * Whether a processor may create the idea's project data: once the idea is approved, and once.
 *
 * @param item The idea's row
 * @param phase The idea's phase
 * @param isProcessor Whether the user can edit every idea in the list (D34)
 */
export function canCreateProjectData(
  item: Record<string, any>,
  phase: IdeaPhase,
  isProcessor: boolean
): boolean {
  const isApproved = phase === IdeaPhase.ApprovedForConcept || phase === IdeaPhase.Provisioned
  return isProcessor && isApproved && !hasProjectData(item)
}

/**
 * How usage statistics count a choice: by its key in the process's configuration, and a choice a
 * customer has added as `other` (the contract's variants).
 *
 * @param key The choice's key
 */
export function choiceVariant(key?: string): 'approve' | 'consider' | 'reject' | 'other' {
  switch (key) {
    case 'approve':
      return 'approve'
    case 'consideration':
      return 'consider'
    case 'reject':
      return 'reject'
    default:
      return 'other'
  }
}

/**
 * The idea's score as a number: the list read gives a calculated field's value as SharePoint
 * sends it, which may be text.
 *
 * @param value The score field's value
 */
export function readScore(value: unknown): number | undefined {
  if (typeof value === 'number') return isFinite(value) ? value : undefined
  if (typeof value !== 'string' || !value.trim()) return undefined
  const score = parseFloat(value.replace(/^\w+;#/, ''))
  return isNaN(score) ? undefined : score
}
