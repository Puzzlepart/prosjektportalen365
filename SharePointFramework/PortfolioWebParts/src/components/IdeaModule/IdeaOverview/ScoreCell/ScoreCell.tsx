import { Button, ProgressBar, Tooltip } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import React, { FC } from 'react'
import { SCORE_FOCUS_TARGET } from '../../focusTargets'
import { MAX_SCORE } from '../../ideaScoring'
import styles from './ScoreCell.module.scss'
import { ScoreDetails } from './ScoreDetails'
import { IScoreCellProps } from './types'
import { useScoreCell } from './useScoreCell'

/**
 * An idea's score in the overview (R5), after a bar that shows it against the most the criteria
 * give (D105), so the ideas can be compared down the column: text for everyone (D10), and for a
 * processor, once the idea is in processing, a button that opens the scoring drawer, named by what
 * it shows and by the idea it scores. Under the pointer and on the keyboard's focus a tooltip shows
 * the five criteria (D112), which a screen reader hears as the score's description; so the text
 * takes the focus too, named by the column and what it shows (WCAG 2.1.1).
 */
export const ScoreCell: FC<IScoreCellProps> = ({ item }) => {
  const {
    text,
    barValue,
    canScore,
    actionText,
    openScoring,
    scoring,
    name,
    description,
    descriptionId,
    setScoreElement,
    tooltip
  } = useScoreCell(item)
  // Hidden from screen readers: the number beside it says the same.
  const bar = barValue !== undefined && (
    <ProgressBar
      className={styles.bar}
      value={barValue}
      max={MAX_SCORE}
      thickness='large'
      aria-hidden
    />
  )
  const score = canScore ? (
    <Button
      ref={setScoreElement}
      appearance='transparent'
      size='small'
      className={styles.scoreButton}
      onClick={openScoring}
      aria-describedby={descriptionId}
      {...{ [SCORE_FOCUS_TARGET]: item.Id }}
    >
      {bar}
      <span className={styles.number}>{text || strings.Idea.ScoreIdeaText}</span>
      <span className={styles.hidden}>{` – ${actionText}`}</span>
    </Button>
  ) : (
    <span
      ref={setScoreElement}
      className={styles.score}
      {...(scoring
        ? { tabIndex: 0, role: 'img', 'aria-label': name, 'aria-describedby': descriptionId }
        : {})}
    >
      {bar}
      <span className={styles.number}>{text}</span>
    </span>
  )
  if (!scoring) return score
  return (
    <>
      <Tooltip
        {...tooltip}
        content={{ className: styles.tooltip, children: <ScoreDetails scoring={scoring} /> }}
      >
        {score}
      </Tooltip>
      <span id={descriptionId} hidden>
        {description}
      </span>
    </>
  )
}
