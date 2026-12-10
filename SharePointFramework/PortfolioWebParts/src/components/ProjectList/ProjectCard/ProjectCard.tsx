import { Card, Skeleton, SkeletonItem, Tooltip } from '@fluentui/react-components'
import { DismissCircle20Regular } from '@fluentui/react-icons'
import strings from 'PortfolioWebPartsStrings'
import { PhaseMark } from 'pp365-shared-library'
import React, { FC, useContext } from 'react'
import { ProjectCardContext } from './context'
import styles from './ProjectCard.module.scss'
import { ProjectCardContent } from './ProjectCardContent'
import { ProjectCardFooter } from './ProjectCardFooter'
import { ProjectCardHeader } from './ProjectCardHeader'
import { useProjectCard } from './useProjectCard'

/** Show a project's phase, logo, metadata and actions, or its loading placeholder. */
export const ProjectCard: FC = (props) => {
  const context = useContext(ProjectCardContext)
  const { isDataLoaded, setIsImageLoaded, phase, phaseAppearance, phaseLabel } = useProjectCard()

  if (!isDataLoaded) {
    return (
      <div className={styles.root}>
        <div className={styles.shimmerGroup}>
          <Skeleton>
            <SkeletonItem style={{ width: '100%', height: 274 }} />
          </Skeleton>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.root}>
      <Card
        className={styles.card}
        {...props}
        floatingAction={
          context.shouldDisplay('ProjectPhase') && (
            <Tooltip
              content={
                <>
                  {strings.PhaseLabel}: <strong>{phase}</strong>
                </>
              }
              relationship='inaccessible'
              withArrow
            >
              {/* The phase's first letter to the eye, its name to a screen reader; it takes the
                  focus, so the tooltip with the name shows to the keyboard too (WCAG 2.1.1). A
                  step a phase term set has is the phase selector's arrow in the step's colour, a
                  decision point with its name; another name keeps the round badge. */}
              <div
                className={phaseAppearance ? styles.phaseArrow : styles.phaseBadge}
                role='img'
                tabIndex={0}
                aria-label={phaseLabel}
              >
                {phaseAppearance ? (
                  <PhaseMark
                    name={phase}
                    appearance={phaseAppearance}
                    content='short'
                    size='large'
                  />
                ) : phase === strings.NotSet ? (
                  <DismissCircle20Regular />
                ) : (
                  phase.slice(0, 1)
                )}
              </div>
            </Tooltip>
          )
        }
      >
        <ProjectCardHeader onImageLoad={() => setIsImageLoaded(true)} />
        <ProjectCardContent />
        <ProjectCardFooter />
      </Card>
    </div>
  )
}
