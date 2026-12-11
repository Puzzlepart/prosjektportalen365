import React, { FC } from 'react'
import styles from './PhaseMark.module.scss'
import { IPhaseMarkProps } from './types'
import { usePhaseMark } from './usePhaseMark'

/**
 * The step a project stands in, as a badge in the shape of the phase selector's arrow: a phase by
 * its letter, a decision point by its name as a lower arrow. The host gives the arrow's colour
 * (`--phase-mark-color`), its shadow (`--phase-mark-shadow`) and its text colour. The step's
 * name is what a screen reader reads, a decision point named as one.
 */
export const PhaseMark: FC<IPhaseMarkProps> = (props) => {
  const { text, label, className } = usePhaseMark(props)
  return (
    <span
      className={className}
      data-phase-mark={props.appearance.isDecisionPoint ? 'decisionPoint' : 'phase'}
    >
      <span className={styles.shadow} />
      {label === text ? (
        <span className={styles.text}>{text}</span>
      ) : (
        <>
          <span className={styles.text} aria-hidden='true'>
            {text}
          </span>
          <span className={styles.label}>{label}</span>
        </>
      )}
    </span>
  )
}

PhaseMark.displayName = 'PhaseMark'
