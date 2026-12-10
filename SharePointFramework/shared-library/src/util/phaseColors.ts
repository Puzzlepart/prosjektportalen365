import { getContrastRatio } from './contrast'

/**
 * The colours a step of the phase selector takes: at rest, under the pointer, when the project
 * stands in it, and then under the pointer.
 */
export type PhaseColors = [string, string, string, string]

/**
 * The colours of a phase without a colour of its own, by phase level (`PhaseLevel`). The phases
 * are light with black text and the current phase dark with white text, each 4.5:1 or more
 * (#1788, chosen over dark phases throughout). The phase selector's stylesheet holds the same
 * colours.
 */
export const DEFAULT_PHASE_COLORS: Record<string, PhaseColors> = {
  project: ['#89ce87', '#54b054', '#336f33', '#2c5f2c'],
  portfolio: ['#9dceee', '#64addb', '#226894', '#1e597f'],
  end: ['#f0c993', '#f09440', '#994f0c', '#83440a']
}

/**
 * The colours of a decision point without a colour of its own. Teal, between the project
 * phases' green and the portfolio phases' blue: light with black text and dark with white text,
 * each 4.5:1 or more.
 */
export const DEFAULT_DECISION_POINT_COLORS: PhaseColors = [
  '#8fd6cf',
  '#5dbfb6',
  '#17706a',
  '#125c57'
]

/**
 * The text colour on a step: white where it reads 4.5:1 on every colour the step takes,
 * otherwise black or white, whichever reads better on the worst of them (WCAG 1.4.3).
 *
 * @param backgrounds The colours the step takes
 */
export function getPhaseTextColor(backgrounds: string[]): string {
  const worst = (color: string) =>
    Math.min(...backgrounds.map((background) => getContrastRatio(color, background) ?? 21))
  if (worst('#ffffff') >= 4.5) return '#ffffff'
  return worst('#000000') >= worst('#ffffff') ? '#000000' : '#ffffff'
}

/**
 * The colour of a step at rest, as the phase selector draws a step the project is not in: the
 * term's own colour (`PhaseColor`) where it has one, otherwise teal for a decision point and the
 * level's colour for a phase.
 *
 * @param properties The term's custom properties in its term set
 * @param isDecisionPoint Whether the term is marked as a decision point
 */
export function getPhaseRestColor(
  properties: Record<string, string>,
  isDecisionPoint: boolean
): string {
  const own = properties?.PhaseColor?.trim()
  if (own) return own
  if (isDecisionPoint) return DEFAULT_DECISION_POINT_COLORS[0]
  const level = properties?.PhaseLevel?.trim().toLowerCase()
  return (DEFAULT_PHASE_COLORS[level] ?? DEFAULT_PHASE_COLORS.project)[0]
}
