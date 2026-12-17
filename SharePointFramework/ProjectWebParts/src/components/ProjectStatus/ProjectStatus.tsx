import strings from 'ProjectWebPartsStrings'
import {
  Fluent,
  ShieldedProjectUnresolvedMessage,
  UserMessage,
  withDefaults
} from 'pp365-shared-library'
import React, { FC } from 'react'
import SPDataAdapter from '../../data'
import { Commands } from './Commands/Commands'
import { EditStatusPanel } from './EditStatusPanel'
import { Header } from './Header/Header'
import styles from './ProjectStatus.module.scss'
import { PublishedStatus } from './PublishedStatus'
import { SectionTabs } from './SectionTabs'
import { SnapshotDialog } from './SnapshotDialog'
import { Sections } from './Sections/Sections'
import { UserMessages } from './UserMessages/UserMessages'
import { ProjectStatusContext } from './context'
import { IProjectStatusProps } from './types'
import { useProjectStatus } from './useProjectStatus'
import resource from 'SharedResources'

const PROJECT_STATUS_DEFAULT_PROPS: Partial<IProjectStatusProps> = {
  title: resource.WebParts_ProjectStatus_Title,
  fieldWidth: 250,
  persistSectionDataAttachmentFileName: 'PersistedSectionDataJson.json',
  snapshotAttachmentFileName: 'Snapshot.png',
  snapshotInDialog: true,
  description: ''
}

/** Displays the selected status report with its sections and report-management actions. */
export const ProjectStatus: FC<IProjectStatusProps> = (incomingProps) => {
  const props = withDefaults(incomingProps, PROJECT_STATUS_DEFAULT_PROPS)
  const { context, isShieldingUnresolved } = useProjectStatus(props)
  const showNoHubAccessMessage =
    !context.state.selectedReport && SPDataAdapter.portalDataService?.isAvailable === false

  return (
    <ProjectStatusContext.Provider value={context}>
      <Fluent>
        <div className={styles.root}>
          <div className={styles.header}>
            <Header />
            <PublishedStatus />
          </div>
          <UserMessages />
          {isShieldingUnresolved || context.state.error || showNoHubAccessMessage ? (
            <div className={styles.messageContainer}>
              {isShieldingUnresolved ? (
                <ShieldedProjectUnresolvedMessage />
              ) : (
                <UserMessage
                  title={strings.ErrorTitle}
                  text={context.state.error?.message ?? strings.ProjectStatusNoHubAccessErrorText}
                  intent='warning'
                />
              )}
            </div>
          ) : (
            <>
              <Commands />
              <SectionTabs />
              <div className={styles.container}>
                <Sections />
              </div>
            </>
          )}
        </div>
        <EditStatusPanel />
        <SnapshotDialog />
      </Fluent>
    </ProjectStatusContext.Provider>
  )
}

ProjectStatus.displayName = 'ProjectStatus'
