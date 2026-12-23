import {
  Avatar,
  Button,
  CardFooter,
  Tooltip,
  useRestoreFocusTarget
} from '@fluentui/react-components'
import {
  PanelRightContractFilled,
  PanelRightContractRegular,
  bundleIcon
} from '@fluentui/react-icons'
import strings from 'PortfolioWebPartsStrings'
import { PersonCard, format } from 'pp365-shared-library'
import React, { FC, useContext } from 'react'
import { ProjectMenu } from '../../ProjectMenu'
import { ProjectCardContext } from '../context'
import styles from './ProjectCardFooter.module.scss'
import { IProjectCardPerson, useProjectCardFooter } from './useProjectCardFooter'
const PanelRight = bundleIcon(PanelRightContractFilled, PanelRightContractRegular)

/**
 * A person on the card. With an e-mail address the picture is a button that opens the person's
 * card (`PersonCard`), named by the role and the name in its tooltip. Without one, the picture is
 * named the same, and the keyboard reaches it so that the tooltip shows (WCAG 2.1.1).
 */
const CardPerson: FC<{ person: IProjectCardPerson }> = ({ person }) =>
  person.email ? (
    <PersonCard
      person={{ name: person.name, email: person.email }}
      tooltip={format(strings.NameValueLabel, person.role, person.name)}
      className={styles.avatar}
    >
      <Avatar {...person.avatar} aria-label={undefined} aria-hidden />
    </PersonCard>
  ) : (
    <Tooltip
      content={
        <>
          <strong>{person.role}</strong>: {person.name}
        </>
      }
      relationship='inaccessible'
      withArrow
    >
      <Avatar className={styles.avatar} tabIndex={0} {...person.avatar} />
    </Tooltip>
  )

/** Show project personas, template identity, quick links and information actions. */
export const ProjectCardFooter: FC = () => {
  const context = useContext(ProjectCardContext)
  const { primaryUser, secondaryUser, ProjectTypeIcon, projectTypeText } = useProjectCardFooter()
  // The project information panel opens from state, so its drawer has no trigger of Fluent's to
  // give the focus back to: the button is marked as its restore target (WCAG 2.4.3).
  const restoreFocusTarget = useRestoreFocusTarget()

  return (
    <CardFooter
      className={styles.footer}
      action={context.actions.map((action) => (
        // The tooltip names the button: with the same text as its title too, it was read twice.
        <Tooltip
          key={action.id}
          content={strings.ProjectInformationPanelButton}
          relationship='label'
          withArrow
        >
          <Button
            className={styles.action}
            appearance='subtle'
            icon={<PanelRight />}
            {...restoreFocusTarget}
            {...action}
          />
        </Tooltip>
      ))}
    >
      <div className={styles.persona}>
        <div hidden={!context.shouldDisplay('PrimaryUserField')}>
          <CardPerson person={primaryUser} />
        </div>
        <div hidden={!context.shouldDisplay('SecondaryUserField')}>
          <CardPerson person={secondaryUser} />
        </div>
      </div>
      <div className={styles.buttons}>
        <Tooltip
          content={
            <>
              <strong>{projectTypeText}</strong> ({context.project?.template})
            </>
          }
          relationship='inaccessible'
          withArrow
        >
          {/* An image named by the type, where a button did nothing (WCAG 4.1.2). */}
          <span
            className={styles.templateTag}
            role='img'
            tabIndex={0}
            aria-label={format(
              strings.ProjectTypeIconLabel,
              projectTypeText,
              context.project?.template
            )}
          >
            <ProjectTypeIcon />
          </span>
        </Tooltip>
        <ProjectMenu
          project={context.project}
          context={context}
          appearance='subtle'
          disabled={!context.project || !context.project.url || context.project.url === '#'}
        />
      </div>
    </CardFooter>
  )
}
