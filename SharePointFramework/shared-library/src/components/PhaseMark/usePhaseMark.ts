import strings from 'SharedLibraryStrings'
import { IPhaseAppearance } from '../../data/phaseAppearances'
import { format } from '../../util/format'
import styles from './PhaseMark.module.scss'
import { IPhaseMarkProps } from './types'

/**
 * The longest name a decision point's badge holds, as in the phase selector: a longer name is
 * shown by the term's letter.
 */
const SHORT_NAME_MAX_LENGTH = 5

/**
 * The name a step is read by: a decision point is told by its name and size to the eye, and as
 * one to a screen reader, the name first (WCAG 2.5.3).
 *
 * @param name The project's phase text
 * @param appearance The step, if a phase term set has it
 */
export function getPhaseMarkLabel(name: string, appearance?: IPhaseAppearance): string {
  return appearance?.isDecisionPoint ? format(strings.Aria.DecisionPointNameLabel, name) : name
}

/**
 * Derives what a phase mark shows: a phase's letter, or a decision point's name where it is
 * short enough, and the name read to a screen reader.
 */
export function usePhaseMark(props: IPhaseMarkProps) {
  const { appearance } = props
  // The project's own text, which may be in another language than the label first read.
  const name = props.name?.trim() || appearance.name
  const hasShortName = appearance.isDecisionPoint && name.length <= SHORT_NAME_MAX_LENGTH
  const text = hasShortName ? name : appearance.letter
  const label = getPhaseMarkLabel(name, appearance)

  const classNames = [styles.phaseMark]
  if (appearance.isDecisionPoint) classNames.push(styles.decisionPoint)

  return { text, label, className: classNames.join(' ') } as const
}
