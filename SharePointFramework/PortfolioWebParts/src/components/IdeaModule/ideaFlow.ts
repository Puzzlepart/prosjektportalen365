import { IListColumn } from 'pp365-shared-library'
import { IdeaConfigurationModel } from 'models'
import { IdeaPhase } from './types'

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

/** The decision's fields. */
export const DECISION_FIELDS = ['GtIdeaDecision', 'GtIdeaDecisionComment']

/**
 * Where an idea is in the flow, as the module read it while the idea had a row in each of the
 * two lists: an approved decision is approved for concept, an approved recommendation (which
 * copied the idea to processing) is in processing, and anything else is registered. What counts
 * as approved is the process's own choices. A decision «Godkjent og synkronisert» is not approved
 * here, as before.
 *
 * @param item The idea's row
 * @param process The idea's process
 */
export function getIdeaPhase(
  item: Record<string, any>,
  process: Pick<IdeaConfigurationModel, 'registration' | 'processing'>
): IdeaPhase {
  const approvedDecision = process.processing.find(
    (choice) => choice.key === 'approve'
  )?.recommendation
  const approvedRecommendation = process.registration.find(
    (choice) => choice.key === 'approve'
  )?.recommendation
  if (approvedDecision && item.GtIdeaDecision === approvedDecision) {
    return IdeaPhase.ApprovedForConcept
  }
  if (approvedRecommendation && item.GtIdeaRecommendation === approvedRecommendation) {
    return IdeaPhase.Processing
  }
  return IdeaPhase.Registration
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
