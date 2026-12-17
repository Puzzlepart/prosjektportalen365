import * as strings from 'PortfolioWebPartsStrings'
import { format, getPhaseMarkLabel, usePhaseAppearance } from 'pp365-shared-library'
import { useContext, useState } from 'react'
import { ProjectCardContext } from './context'
import styles from './ProjectCard.module.scss'
import { CardProps } from '@fluentui/react-components'

/**
 * Track image readiness and derive the card's link, its access styling and its phase badge: the
 * phase's name, the step as a phase term set has it (its letter, and whether it is a decision
 * point), and the name the badge is read by.
 */
export function useProjectCard() {
  const context = useContext(ProjectCardContext)
  const phase = context.project?.phase ? context.project.phase : strings.NotSet
  const phaseAppearance = usePhaseAppearance(context.project?.phase)
  const phaseLabel = format(
    strings.NameValueLabel,
    strings.PhaseLabel,
    getPhaseMarkLabel(phase, phaseAppearance)
  )
  const [isImageLoaded, setIsImageLoaded] = useState(!context.project?.logo)
  const documentCardProps: Omit<CardProps, 'onClickHref'> & { onClickHref: string } = {
    title: '',
    onClickHref: context.project?.url || '#',
    className: styles.root,
    style: {}
  }
  if (context.project?.hasUserAccess === false) {
    documentCardProps.onClickHref = '#'
    documentCardProps.title = strings.NoAccessMessage
    documentCardProps.style = { opacity: '20%', cursor: 'default' }
  }
  return {
    isDataLoaded: context.isDataLoaded && isImageLoaded,
    setIsImageLoaded,
    documentCardProps,
    phase,
    phaseAppearance,
    phaseLabel
  }
}
