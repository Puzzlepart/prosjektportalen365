import { Tag, useId } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { getFluentIcon, NAVIGATION_KEY_ATTRIBUTE } from 'pp365-shared-library'
import React, { FC } from 'react'
import styles from './IdeaQueueList.module.scss'
import { IIdeaQueueListProps } from './types'

/**
 * «Behandlingskøer» on the start page: the processors' queues (D34) in one framed list, each row a
 * link to the queue with its name, what it holds and its number of ideas. An idea can be in two of
 * them (a partly scored one awaits both its score and its decision), so nothing sums them or draws
 * them as steps.
 */
export const IdeaQueueList: FC<IIdeaQueueListProps> = ({ queues }) => {
  const headingId = useId('idea-queues')
  return (
    <section className={styles.queues}>
      <h3 id={headingId} className={styles.heading}>
        {strings.Idea.QueuesHeading}
      </h3>
      {/* An explicit role: Safari drops a list's role when its markers are hidden. */}
      <ul className={styles.list} role='list' aria-labelledby={headingId}>
        {queues.map((queue) => (
          <li key={queue.key}>
            <a
              className={styles.queue}
              href={queue.href}
              onClick={queue.onClick}
              aria-label={queue.label}
              aria-describedby={queue.descriptionId}
              {...{ [NAVIGATION_KEY_ATTRIBUTE]: queue.key }}
            >
              <span className={styles.icon}>{getFluentIcon(queue.iconName, { size: 24 })}</span>
              <span className={styles.text}>
                <span className={styles.title}>{queue.title}</span>
                <span id={queue.descriptionId} className={styles.description}>
                  {queue.description}
                </span>
              </span>
              <Tag appearance='brand' size='small'>
                {queue.count}
              </Tag>
              <span className={styles.arrow}>{getFluentIcon('ChevronRight', { size: 20 })}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
