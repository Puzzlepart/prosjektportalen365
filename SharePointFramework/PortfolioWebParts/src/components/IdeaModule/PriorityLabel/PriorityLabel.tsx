import { mergeClasses } from '@fluentui/react-components'
import {
  ArrowCircleUp16Filled,
  ArrowCircleUpRight16Filled,
  CircleHint16Regular,
  DismissCircle16Filled,
  FluentIcon,
  SubtractCircle16Filled
} from '@fluentui/react-icons'
import React, { FC } from 'react'
import { getPriorityLevel, PriorityLevel } from '../ideaScoring'
import styles from './PriorityLabel.module.scss'
import { IPriorityLabelProps } from './types'

/** Each priority's icon: a shape of its own, so the colour is not alone (WCAG 1.4.1). */
const LEVEL_ICONS: Record<PriorityLevel, FluentIcon> = {
  must: ArrowCircleUp16Filled,
  should: ArrowCircleUpRight16Filled,
  could: SubtractCircle16Filled,
  wont: DismissCircle16Filled,
  notSet: CircleHint16Regular
}

/**
 * An idea's priority (D103): its name after an icon with a shape and a colour by its place in the
 * formula's order. Without a background of its own, so it does not compete with the phase's tag
 * beside it. Nothing for an idea without one.
 */
export const PriorityLabel: FC<IPriorityLabelProps> = ({ label }) => {
  const name = typeof label === 'string' ? label.trim() : ''
  if (!name) return null
  const level = getPriorityLevel(label)
  const Icon = LEVEL_ICONS[level]
  return (
    <span className={styles.priorityLabel} title={name}>
      <span className={mergeClasses(styles.icon, styles[level])}>
        <Icon />
      </span>
      <span className={styles.name}>{name}</span>
    </span>
  )
}
