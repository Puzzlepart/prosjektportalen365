import * as strings from 'PortfolioWebPartsStrings'
import React, { FC } from 'react'
import { PriorityLabel } from '../PriorityLabel'
import styles from './IdeaScoringSection.module.scss'
import { useIdeaScoringSection } from './useIdeaScoringSection'

/**
 * The idea page's section «Vurdering» (R5), for everyone who sees the idea (D10): the score and the
 * priority, the five criteria with their numbers, each with its level's text to open, and the
 * adjustment with its comment; «Ikke vurdert ennå» before anything is scored.
 */
export const IdeaScoringSection: FC = () => {
  const section = useIdeaScoringSection()
  return (
    <section className={styles.scoringSection} aria-labelledby={section.headingId}>
      <h3 id={section.headingId} className={styles.title}>
        {strings.Idea.ScoringSectionTitle}
      </h3>
      {section.isScored ? (
        <>
          <dl className={styles.summary}>
            <div className={styles.summaryItem}>
              <dt>{section.scoreLabel}</dt>
              <dd>{section.scoreText}</dd>
            </div>
            <div className={styles.summaryItem}>
              <dt>{section.priorityLabel}</dt>
              <dd>
                <PriorityLabel label={section.priority} />
              </dd>
            </div>
          </dl>
          <ul className={styles.criteria}>
            {section.criteria.map((criterion) => (
              <li key={criterion.fieldName}>
                {criterion.level ? (
                  <details>
                    <summary>
                      {criterion.title}: <strong>{criterion.number ?? criterion.level}</strong>
                    </summary>
                    <p className={styles.level}>{criterion.level}</p>
                  </details>
                ) : (
                  <span className={styles.notSet}>
                    {criterion.title}: {strings.NotSet}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {section.adjustment && (
            <p className={styles.adjustment}>
              {section.adjustment.label}: <strong>{section.adjustment.value}</strong>
              {section.adjustment.comment && ` – ${section.adjustment.comment}`}
            </p>
          )}
        </>
      ) : (
        <p className={styles.notScored}>{strings.Idea.NotScoredText}</p>
      )}
    </section>
  )
}
