import strings from 'SharedLibraryStrings'
import { CSSProperties } from 'react'
import { IPhaseAppearance } from '../../data/phaseAppearances'
import { format } from '../../util/format'
import styles from './PhaseMark.module.scss'
import { IPhaseMarkProps } from './types'
import { usePhaseAppearance } from './usePhaseAppearances'

/**
 * The longest name a decision point's short form holds, as in the phase selector: a longer name
 * is shown by the term's letter.
 */
const SHORT_NAME_MAX_LENGTH = 5

/**
 * The name a step is read by: a decision point is told by its colour and size to the eye, and by
 * its name to a screen reader, the name first (WCAG 1.4.1, 2.5.3).
 *
 * @param name The project's phase text
 * @param appearance How the step is drawn, if it is known
 */
export function getPhaseMarkLabel(name: string, appearance?: IPhaseAppearance): string {
  return appearance?.isDecisionPoint ? format(strings.Aria.DecisionPointNameLabel, name) : name
}

/**
 * Derives what a phase mark shows and how: the step's appearance by its name, the text in the
 * arrow, the name read to a screen reader, and the colours.
 */
export function usePhaseMark(props: IPhaseMarkProps) {
  const found = usePhaseAppearance(props.name)
  const appearance = props.appearance ?? found
  if (!appearance) return { appearance } as const

  // The project's own text, which may be in another language than the label first read.
  const name = props.name?.trim() || appearance.name
  const hasShortName = appearance.isDecisionPoint && name.length <= SHORT_NAME_MAX_LENGTH
  const text = props.content === 'short' && !hasShortName ? appearance.letter : name
  const label = getPhaseMarkLabel(name, appearance)

  const classNames = [styles.phaseMark]
  if (props.size === 'large') classNames.push(styles.large)
  if (appearance.isDecisionPoint) classNames.push(styles.decisionPoint)

  const style = {
    '--phase-mark-color': appearance.color,
    '--phase-mark-text': appearance.textColor
  } as CSSProperties

  return { appearance, text, label, className: classNames.join(' '), style } as const
}
