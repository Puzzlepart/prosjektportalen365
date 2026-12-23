import { ProgressBar } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import React, { FC } from 'react'
import { IIdeaScoring, MAX_LEVEL } from '../../../ideaScoring'
import styles from './ScoreDetails.module.scss'

/**
 * What an idea's score is made of (D112): the five criteria, each with its number and a bar that
 * shows it against the highest, the adjustment where there is one, and which way the numbers go,
 * since a 5 for the risk is a low one. Each level's text is on the idea page.
 */
export const ScoreDetails: FC<{ scoring: IIdeaScoring }> = ({ scoring }) => (
  <div className={styles.scoreDetails}>
    <div className={styles.title}>{strings.Idea.ScoringSectionTitle}</div>
    <dl className={styles.criteria}>
      {scoring.criteria.map(({ fieldName, title, level, number }) => (
        <div key={fieldName} className={styles.criterion}>
          <dt>{title}</dt>
          {number === undefined ? (
            <dd className={styles.notSet}>{level ?? strings.NotSet}</dd>
          ) : (
            <dd>
              <ProgressBar
                className={styles.bar}
                value={number}
                max={MAX_LEVEL}
                thickness='large'
                aria-hidden
              />
              <span className={styles.number}>{number}</span>
            </dd>
          )}
        </div>
      ))}
      {scoring.adjustment && (
        <div className={styles.criterion}>
          <dt>{scoring.adjustment.label}</dt>
          <dd>
            <span className={styles.number}>{scoring.adjustment.value}</span>
          </dd>
        </div>
      )}
    </dl>
    <div className={styles.scale}>{strings.Idea.ScoreScaleText}</div>
  </div>
)
