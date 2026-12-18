import type { EditableSPField } from 'pp365-shared-library'
import resource from 'SharedResources'
import { SCORING_CRITERIA } from './ideaFlow'

/** One of the five criteria of the scoring: its field, its name and its levels. */
export interface IScoringCriterion {
  /**
   * The criterion's choice field.
   */
  fieldName: string
  /**
   * The criterion's name, as the list names its field.
   */
  title: string
  /**
   * The five levels, as the field's choices word them: each starts with its number («4=…»).
   */
  levels: string[]
}

/**
 * The priority as the list's formula gives it: the name while a criterion is not set (D12), the
 * limits from the highest, and the name below the lowest (D11). The names keep the space
 * character SharePoint sorts on.
 */
export interface IPriorityRule {
  notSet: string
  limits: { above: number; name: string }[]
  otherwise: string
}

/** The criteria's names when the list does not name a field, as the templates name them. */
const CRITERION_TITLES: Record<string, string> = {
  GtIdeaStrategicValue: resource.SiteFields_GtIdeaStrategicValue_DisplayName,
  GtIdeaQualityBenefit: resource.SiteFields_GtIdeaQualityBenefit_DisplayName,
  GtIdeaEconomicBenefit: resource.SiteFields_GtIdeaEconomicBenefit_DisplayName,
  GtIdeaOperationalNeed: resource.SiteFields_GtIdeaOperationalNeed_DisplayName,
  GtIdeaRisk: resource.SiteFields_GtIdeaRisk_DisplayName
}

/**
 * The five criteria of the scoring, with their names and levels as the list's fields have them,
 * so a customer's own wording is used. A criterion whose field the list lacks has no levels.
 *
 * @param fields The list's fields, as the list read gives them
 */
export function getScoringCriteria(fields: EditableSPField[] = []): IScoringCriterion[] {
  return SCORING_CRITERIA.map((fieldName) => {
    const field = fields.find((candidate) => candidate.internalName === fieldName)
    return {
      fieldName,
      title: field?.displayName || CRITERION_TITLES[fieldName],
      levels: field?.choices ?? []
    }
  })
}

/**
 * A level's number: its text's first character, as the list's `…Number` formulas read it.
 *
 * @param level The level's text («4=…»)
 */
export function levelNumber(level?: string): number | undefined {
  const number = parseInt(level?.charAt(0) ?? '', 10)
  return isNaN(number) ? undefined : number
}

/**
 * The score as the list computes it: the five levels' numbers and the adjustment.
 *
 * @param values The criteria's levels, by field
 * @param adjustment The adjustment
 */
export function computeScore(values: Record<string, string | undefined>, adjustment = 0): number {
  return SCORING_CRITERIA.reduce(
    (score, fieldName) => score + (levelNumber(values[fieldName]) ?? 0),
    isFinite(adjustment) ? adjustment : 0
  )
}

/**
 * How many of the five criteria are set.
 *
 * @param values The criteria's levels, by field
 */
export function countScored(values: Record<string, any>): number {
  return SCORING_CRITERIA.filter((fieldName) => !!values[fieldName]).length
}

/**
 * The text of an XML attribute or element as SharePoint escapes it.
 *
 * @param text The escaped text
 */
function unescapeXml(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_match, decimal) => String.fromCharCode(parseInt(decimal, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

/**
 * The priority's rule, read from the formula of the list's `GtIdeaPriority` field (D11), in the
 * shape the install script writes: «Ikke satt» while a criterion is blank, then the limits from the
 * highest, then the name below them. SharePoint keeps it in the field's schema with the fields'
 * bare internal names and the functions in English; the install script names the fields in
 * brackets, which is read too. A formula of another shape gives none, and the priority is left to
 * SharePoint.
 *
 * @param fields The list's fields, as the list read gives them
 */
export function readPriorityRule(fields: EditableSPField[] = []): IPriorityRule | undefined {
  const field = fields.find((candidate) => candidate.internalName === 'GtIdeaPriority')
  const schema = field?.SchemaXml ?? ''
  const formula = unescapeXml(/<Formula>([\s\S]*?)<\/Formula>/.exec(schema)?.[1] ?? '').trim()
  // A field is `[Name]` or `InternalName`.
  const notSet =
    /^=\s*IF\(\s*OR\((?:\s*ISBLANK\(\s*(?:\[[^\]]+\]|\w+)\s*\)\s*,?)+\)\s*,\s*"([^"]*)"/.exec(
      formula
    )?.[1]
  const limits: IPriorityRule['limits'] = []
  const limitPattern = /IF\(\s*(?:\[[^\]]+\]|\w+)\s*>\s*(\d+(?:\.\d+)?)\s*,\s*"([^"]*)"/g
  for (let match = limitPattern.exec(formula); match; match = limitPattern.exec(formula)) {
    limits.push({ above: Number(match[1]), name: match[2] })
  }
  const otherwise = /,\s*"([^"]*)"\s*\)+$/.exec(formula)?.[1]
  if (notSet === undefined || limits.length === 0 || otherwise === undefined) return undefined
  return { notSet, limits, otherwise }
}

/**
 * The priority the list will compute: the rule's «Ikke satt» while a criterion is not set (D12),
 * else the name of the first limit the score is above, else the name below them.
 *
 * @param rule The priority's rule, read from the list
 * @param values The criteria's levels, by field
 * @param score The score
 */
export function computePriority(
  rule: IPriorityRule,
  values: Record<string, string | undefined>,
  score: number
): string {
  if (countScored(values) < SCORING_CRITERIA.length) return rule.notSet
  return rule.limits.find(({ above }) => score > above)?.name ?? rule.otherwise
}

/** The colour of a priority's badge, by its place in the formula's order (the name says it too). */
export type PriorityColor = 'success' | 'brand' | 'warning' | 'danger' | 'informative'

/**
 * A priority's colour: the formula's names start with a space character that gives their order,
 * «Må ha» (U+2000) to «Skal ikke ha» (U+2003); «Ikke satt» and any other are neutral. The badge
 * always shows the name, so the colour never tells it alone.
 *
 * @param label The priority as the list gives it
 */
export function priorityColor(label?: string): PriorityColor {
  const colors: PriorityColor[] = ['success', 'brand', 'warning', 'danger']
  const rank = (label?.charCodeAt(0) ?? 0) - 0x2000
  return colors[rank] ?? 'informative'
}
