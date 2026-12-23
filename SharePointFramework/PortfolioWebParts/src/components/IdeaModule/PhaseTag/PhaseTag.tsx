import { mergeClasses } from '@fluentui/react-components'
import React, { FC } from 'react'
import { getStageByName } from '../phaseColumn'
import { StatusTag } from '../StatusTag'
import { IdeaPhase, IdeaStage } from '../types'
import styles from './PhaseTag.module.scss'
import { IPhaseTagProps } from './types'

/** The class with each phase's colours. */
const STAGE_CLASSES: Record<IdeaStage, string> = {
  [IdeaPhase.Registration]: styles.registration,
  [IdeaPhase.Processing]: styles.processing,
  [IdeaPhase.ApprovedForConcept]: styles.approved,
  [IdeaPhase.Provisioned]: styles.provisioned,
  rejected: styles.rejected
}

/**
 * An idea's phase, or «Avvist», as a tag in the phase's colour (D102): the same in the overview's
 * column «Fase» as in «Mine siste ideer» on the start page (D99). The name is always there, so the
 * colour never tells the phase alone (WCAG 1.4.1).
 */
export const PhaseTag: FC<IPhaseTagProps> = ({ name }) => (
  <StatusTag
    label={name}
    className={mergeClasses(styles.phaseTag, STAGE_CLASSES[getStageByName(name)])}
  />
)
