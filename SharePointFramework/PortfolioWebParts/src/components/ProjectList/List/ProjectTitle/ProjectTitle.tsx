import { Button, Link, Text, useRestoreFocusTarget } from '@fluentui/react-components'
import {
  PanelRightContractFilled,
  PanelRightContractRegular,
  bundleIcon
} from '@fluentui/react-icons'
import * as strings from 'PortfolioWebPartsStrings'
import React, { FC } from 'react'
import styles from './ProjectTitle.module.scss'
import { IProjectTitleProps } from './types'

const PanelRight = bundleIcon(PanelRightContractFilled, PanelRightContractRegular)

/**
 * A project's title in the list view, as the portfolio overview's title cell has it: the title links
 * to the project where the user has access, and a button beside it opens the project information
 * the project cards open. The title gives way to the button, ending in «…» in a narrow column, so
 * the button is always in view. The panel opens from state, so the button is where the focus goes
 * back when it closes (WCAG 2.4.3). A site that awaits the setup has no information to show yet.
 */
export const ProjectTitle: FC<IProjectTitleProps> = ({ project, onShowProjectInformation }) => {
  const restoreFocusTarget = useRestoreFocusTarget()
  const title = project.hasUserAccess ? (
    <Link
      className={styles.title}
      href={project.url}
      target='_blank'
      rel='noopener noreferrer'
      title={project.title}
    >
      {project.title}
    </Link>
  ) : (
    <Text size={200} className={styles.title} title={project.title}>
      {project.title}
    </Text>
  )
  return (
    <div className={styles.root}>
      {title}
      {onShowProjectInformation && !project.isAwaitingSetup && (
        <Button
          className={styles.action}
          appearance='transparent'
          size='small'
          icon={<PanelRight />}
          title={strings.ProjectInformationPanelButton}
          aria-label={strings.ProjectInformationPanelButton}
          onClick={() => onShowProjectInformation(project)}
          {...restoreFocusTarget}
        />
      )}
    </div>
  )
}
