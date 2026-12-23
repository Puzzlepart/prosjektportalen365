import { mergeClasses } from '@fluentui/react-components'
import { UserMessage } from 'pp365-shared-library'
import * as strings from 'ProjectExtensionsStrings'
import React, { FC } from 'react'
import styles from './ProjectDataMessage.module.scss'
import { projectDataMessageText } from './projectDataMessageText'
import { IProjectDataMessageProps } from './types'
import { useTabPointer } from './useTabPointer'

/**
 * Tells that project data was found for the project, and points at the tab that shows them. A
 * warning when the setup leaves some of the values out with the template chosen. The pointer is
 * decoration: the tab is named, and comes right after the message.
 */
export const ProjectDataMessage: FC<IProjectDataMessageProps> = ({ tabId, unused }) => {
  const { ref, left } = useTabPointer(tabId)
  const text = projectDataMessageText(unused)
  return (
    <div className={mergeClasses(styles.root, unused && styles.warning)} ref={ref}>
      <UserMessage
        // Made anew when it says something else: a message bar announces itself as it mounts
        // (WCAG 4.1.3).
        key={text}
        title={strings.ProjectDataFoundTitle}
        text={text}
        intent={unused ? 'warning' : 'info'}
      />
      {left !== undefined && (
        <span className={styles.pointer} style={{ left }} aria-hidden='true' data-pointer />
      )}
    </div>
  )
}
