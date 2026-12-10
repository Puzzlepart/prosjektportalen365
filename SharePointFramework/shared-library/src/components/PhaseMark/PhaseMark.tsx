import React, { FC } from 'react'
import styles from './PhaseMark.module.scss'
import { IPhaseMarkProps } from './types'
import { usePhaseMark } from './usePhaseMark'

/**
 * The step a project stands in, where the phase is known as a text: an arrow holding the step's
 * name or its short form, in the colour the phase selector gives the step. A decision point is a
 * lower arrow in its own colour, and is named as one to a screen reader. A name that no phase
 * term set has is shown as the fallback, or as the text it is.
 */
export const PhaseMark: FC<IPhaseMarkProps> = (props) => {
  const { appearance, text, label, className, style } = usePhaseMark(props)
  if (!appearance) return <>{props.fallback ?? props.name ?? null}</>
  return (
    <span
      className={className}
      style={style}
      data-phase-mark={appearance.isDecisionPoint ? 'decisionPoint' : 'phase'}
    >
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
