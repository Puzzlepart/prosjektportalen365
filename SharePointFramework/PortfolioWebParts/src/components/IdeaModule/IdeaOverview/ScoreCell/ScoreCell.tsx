import { Button } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import React, { FC } from 'react'
import { SCORE_FOCUS_TARGET } from '../../focusTargets'
import styles from './ScoreCell.module.scss'
import { IScoreCellProps } from './types'
import { useScoreCell } from './useScoreCell'

/**
 * An idea's score in the overview (R5): text for everyone (D10), and for a processor, once the idea
 * is in processing, a button that opens the scoring drawer, named by what it shows and by the idea
 * it scores.
 */
export const ScoreCell: FC<IScoreCellProps> = ({ item }) => {
  const { text, canScore, actionText, openScoring } = useScoreCell(item)
  if (!canScore) return <>{text}</>
  return (
    <Button
      appearance='transparent'
      size='small'
      className={styles.scoreButton}
      onClick={openScoring}
      {...{ [SCORE_FOCUS_TARGET]: item.Id }}
    >
      <span>{text || strings.Idea.ScoreIdeaText}</span>
      <span className={styles.hidden}>{` – ${actionText}`}</span>
    </Button>
  )
}
