import { Button, Card, CardFooter, Text } from '@fluentui/react-components'
import { ArrowRightFilled, ArrowRightRegular, bundleIcon, ClockFilled } from '@fluentui/react-icons'
import strings from 'PortfolioWebPartsStrings'
import { format, OverflowTagMenu } from 'pp365-shared-library'
import React, { FC, useContext } from 'react'
import { ProjectCardContext } from '../ProjectCard/context'
import { ProjectCardHeader } from '../ProjectCard/ProjectCardHeader'
import styles from './AwaitingSetupCard.module.scss'

const ArrowRight = bundleIcon(ArrowRightFilled, ArrowRightRegular)

/** The one tag of the card: that the site awaits the setup. */
const AWAITING_SETUP_TAGS = [strings.AwaitingSetupLabel]

/**
 * The card of a site created for a project that the setup has not been run on: its title and
 * logo as on a project's card, that it awaits the setup, and a link to the site, where the setup
 * starts for its owner. It has none of a project's metadata, which the setup makes. What it does
 * have looks as on a project's card: the tag is the one a project's fields are shown in, and the
 * link has the look of the buttons at a project card's foot, across the whole of it.
 */
export const AwaitingSetupCard: FC = () => {
  const { project } = useContext(ProjectCardContext)

  return (
    <div className={styles.root}>
      <Card className={styles.card}>
        <ProjectCardHeader />
        <div className={styles.content}>
          <OverflowTagMenu tags={AWAITING_SETUP_TAGS} icon={ClockFilled} />
          <Text size={200} className={styles.description}>
            {strings.AwaitingSetupDescription}
          </Text>
        </div>
        <CardFooter className={styles.footer}>
          {/* Named by the project too: several cards have the same button (WCAG 2.4.4). */}
          <Button
            as='a'
            className={styles.action}
            href={project?.url}
            target='_blank'
            rel='noopener noreferrer'
            appearance='subtle'
            icon={<ArrowRight />}
            iconPosition='after'
            aria-label={format(strings.CompleteSetupAriaLabel, project?.title)}
          >
            {strings.CompleteSetupLabel}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
