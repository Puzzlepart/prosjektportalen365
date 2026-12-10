import React, { FC } from 'react'
import { ChangePhaseDialog } from './ChangePhaseDialog/ChangePhaseDialog'
import { ProjectPhasesContext } from './context'
import { ProjectPhase } from './ProjectPhase'
import styles from './ProjectPhases.module.scss'
import { IProjectPhasesProps } from './types'
import { useProjectPhases } from './useProjectPhases'
import { FluentProvider, IdPrefixProvider, Toaster } from '@fluentui/react-components'
import {
  LoadingSkeleton,
  ShieldedProjectUnresolvedMessage,
  UserMessage,
  customLightTheme,
  withDefaults
} from 'pp365-shared-library'
import strings from 'ProjectWebPartsStrings'
import resource from 'SharedResources'

/**
 * Default props for `ProjectPhases`, also used by the web part property pane
 */
export const PROJECT_PHASES_DEFAULT_PROPS: Partial<IProjectPhasesProps> = {
  phaseField: resource.SiteFields_GtProjectPhase_DisplayName,
  currentPhaseViewName: resource.View_CurrentPhase_DisplayName,
  syncPropertiesAfterPhaseChange: true,
  commentMinLength: 4,
  subTextTruncateLength: 50
}

/** Displays the project's phases and guides permitted users through a phase change. */
export const ProjectPhases: FC<IProjectPhasesProps> = (incomingProps) => {
  const props = withDefaults(incomingProps, PROJECT_PHASES_DEFAULT_PROPS)
  const { rootRef, context, fluentProviderId, toasterId, isShieldingUnresolved } =
    useProjectPhases(props)
  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme} className={styles.root} ref={rootRef}>
        <div className={styles.container}>
          <ProjectPhasesContext.Provider value={context}>
            {context.state.isDataLoaded || !!context.state.error ? (
              <>
                <ul className={styles.phaseList} aria-label={strings.Aria.PhaseListLabel}>
                  {context.state.data.phases
                    .filter((p) => p.isVisible)
                    .map((phase, idx, phases) => {
                      if (
                        phase.isEndPhase &&
                        context.state.phase?.id !== phases[phases.length - 2]?.id &&
                        context.state.phase?.id !== phases[phases.length - 1]?.id
                      ) {
                        return null
                      }

                      return <ProjectPhase key={idx} phase={phase} />
                    })}
                </ul>
                {isShieldingUnresolved && (
                  <div className={styles.hubSyncWarning}>
                    <ShieldedProjectUnresolvedMessage readOnly />
                  </div>
                )}
                {context.state.hubSyncWarning && (
                  <div className={styles.hubSyncWarning}>
                    <UserMessage
                      title={strings.HubSyncWarningTitle}
                      text={context.state.hubSyncWarning}
                      intent='warning'
                    />
                  </div>
                )}
                {context.state.archiveLogWarning && (
                  <div className={styles.hubSyncWarning}>
                    <UserMessage
                      title={strings.ArchiveLogWarningTitle}
                      text={context.state.archiveLogWarning}
                      intent='warning'
                    />
                  </div>
                )}
                {/* Mounted while a phase waits for confirmation, so each opening starts afresh. */}
                {context.state.confirmPhase && <ChangePhaseDialog />}
              </>
            ) : (
              <LoadingSkeleton />
            )}
          </ProjectPhasesContext.Provider>
          <Toaster toasterId={toasterId} />
        </div>
      </FluentProvider>
    </IdPrefixProvider>
  )
}
ProjectPhases.displayName = 'Project Phases'
