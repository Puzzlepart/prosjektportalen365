import { ProjectPhaseModel } from '../models/ProjectPhaseModel'
import { getLocalizedProperty } from '../taxonomy/localProperties'
import type { ITermInfo } from '../taxonomy/types'
import { getPhaseRestColor, getPhaseTextColor } from '../util/phaseColors'

/**
 * How a step of a phase term set is drawn where only its name is known: the portfolio has a
 * project's phase as text, not as a term.
 */
export interface IPhaseAppearance {
  /** The step's name, in the language of the label that was matched. */
  name: string

  /** The step's letter in that language: `PhaseLetter`, or the first letter of the name. */
  letter: string

  /** Whether the step is a decision point (`DecisionPoint` set to `true` on the term). */
  isDecisionPoint: boolean

  /** The step's colour at rest, as the phase selector draws a step the project is not in. */
  color: string

  /** Black or white, whichever reads on the colour (WCAG 1.4.3). */
  textColor: string
}

/** The terms of one phase term set, read with their local properties. */
export interface IPhaseTermSet {
  termSetId: string
  terms: ITermInfo[]
}

/** The steps of an installation's phase term sets, by name. Read with `getPhaseAppearance`. */
export type PhaseAppearances = ReadonlyMap<string, IPhaseAppearance>

/** A name as the lookup compares it: without surrounding spaces, and its case left out. */
function toKey(name: string): string {
  return (name ?? '').trim().toLowerCase()
}

/**
 * Gathers how each step of the term sets is drawn, by every label the step has, so a project's
 * phase text is found whatever language its site wrote it in. A name that two term sets share
 * keeps the first one's appearance: give the installation's default term set first.
 *
 * @param termSets The phase term sets, their terms read with `localProperties`
 */
export function buildPhaseAppearances(termSets: IPhaseTermSet[]): PhaseAppearances {
  const appearances = new Map<string, IPhaseAppearance>()
  for (const { termSetId, terms } of termSets ?? []) {
    for (const term of terms ?? []) {
      const phase = new ProjectPhaseModel(term, termSetId, undefined)
      const color = getPhaseRestColor(phase.properties, phase.isDecisionPoint)
      const textColor = getPhaseTextColor([color])
      for (const label of term.labels ?? []) {
        const key = toKey(label?.name)
        if (!key || appearances.has(key)) continue
        const name = label.name.trim()
        appearances.set(key, {
          name,
          letter:
            getLocalizedProperty(term, termSetId, 'PhaseLetter', label.languageTag) ||
            name.substring(0, 1).toUpperCase(),
          isDecisionPoint: phase.isDecisionPoint,
          color,
          textColor
        })
      }
    }
  }
  return appearances
}

/**
 * How the step named `name` is drawn, or `undefined` for a name no term set has (a term renamed
 * after the project went into it, a term set no template names) and while the term sets are
 * not read.
 *
 * @param appearances The steps, from `buildPhaseAppearances`
 * @param name A project's phase text
 */
export function getPhaseAppearance(
  appearances: PhaseAppearances,
  name: string
): IPhaseAppearance | undefined {
  const key = toKey(name)
  return key ? appearances?.get(key) : undefined
}
