import { Button } from '@fluentui/react-components'
import {
  CustomEditPanel,
  getFluentIcon,
  LoadingSkeleton,
  PropertyList,
  UserMessage
} from 'pp365-shared-library'
import * as strings from 'ProjectExtensionsStrings'
import React, { FC } from 'react'
import styles from './ProjectDataSection.module.scss'
import { useProjectDataSection } from './useProjectDataSection'

/**
 * The «Prosjektdata» tab: the project's row in the hub's Prosjektdata in read mode, as the
 * project information shows a project's properties, and «Rediger prosjektdata» for a user who
 * may edit the row, which opens it in the form the project information is edited in.
 */
export const ProjectDataSection: FC = () => {
  const section = useProjectDataSection()
  if (section.loadFailed) {
    return <UserMessage text={strings.ProjectDataLoadFailedText} intent='error' />
  }
  if (section.isLoading) return <LoadingSkeleton />
  return (
    <div className={styles.root}>
      {section.unusedText && (
        <UserMessage key={section.unusedText} text={section.unusedText} intent='warning' />
      )}
      {section.canEdit && (
        <div className={styles.actions}>
          <Button
            appearance='subtle'
            icon={getFluentIcon('Edit')}
            onClick={section.edit}
            {...section.editButton}
          >
            {strings.ProjectDataEditButtonText}
          </Button>
        </div>
      )}
      {section.properties.length > 0 ? (
        <PropertyList
          properties={section.properties}
          phaseText={section.phaseText}
          className={styles.properties}
        />
      ) : (
        <UserMessage text={strings.ProjectDataEmptyText} />
      )}
      {section.form && <CustomEditPanel {...section.form} />}
    </div>
  )
}
