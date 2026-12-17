import * as strings from 'ProjectWebPartsStrings'
import React, { FC, useContext } from 'react'
import ReactMarkdown from 'react-markdown'
import { isEmpty } from 'underscore'
import { ProjectPhasesContext } from '../../context'
import { isShownAsDecisionPoint } from '../../decisionPoint'
import { CHANGE_PHASE } from '../../reducer'
import styles from './ProjectPhasePopover.module.scss'
import { IProjectPhasePopoverProps } from './types'
import { usePhaseArchiveStatus } from './usePhaseArchiveStatus'
import {
  Button,
  FluentProvider,
  IdPrefixProvider,
  MessageBar,
  useId
} from '@fluentui/react-components'
import {
  bundleIcon,
  CheckboxArrowRightFilled,
  CheckboxArrowRightRegular,
  TaskListLtrFilled,
  TaskListLtrRegular
} from '@fluentui/react-icons'
import { customLightTheme, getFluentIcon, format } from 'pp365-shared-library'
import resource from 'SharedResources'

const Icons = {
  TaskList: bundleIcon(TaskListLtrFilled, TaskListLtrRegular),
  CheckboxArrowRight: bundleIcon(CheckboxArrowRightFilled, CheckboxArrowRightRegular)
}

/** Shows a phase's checkpoint and archive status and offers a phase change. */
export const ProjectPhasePopover: FC<IProjectPhasePopoverProps> = (props) => {
  const context = useContext(ProjectPhasesContext)
  const fluentProviderId = useId('fp-project-phase-popover')
  const { archiveOperation, hasArchiveData } = usePhaseArchiveStatus(props.phase?.name)

  if (!props.target) return null
  const { phase } = props
  const stats = Object.keys(phase.checklistData.stats)
  // A decision point is not a phase, so its action and the reason it is disabled say so.
  const isDecisionPoint = isShownAsDecisionPoint(context.props, phase)
  const changeText = isDecisionPoint ? strings.ChangeToDecisionPointText : strings.ChangePhaseText
  const currentText = isDecisionPoint
    ? strings.Aria.CurrentDecisionPointText
    : strings.Aria.CurrentPhaseText

  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme}>
        <div className={styles.root}>
          <h2 id={props.titleId} className={styles.title}>
            {phase.name}
          </h2>
          <div className={styles.body}>
            <p className={styles.subText}>{phase.subText}</p>
            <p id={props.descriptionId}>{phase.description}</p>
            <div hidden={isEmpty(stats)}>
              {stats.map((status, idx) => (
                <div key={idx}>
                  <ReactMarkdown>
                    {format(
                      strings.CheckPointsStatus,
                      phase.checklistData.stats[status],
                      status.toLowerCase()
                    )}
                  </ReactMarkdown>
                </div>
              ))}
            </div>

            {hasArchiveData && archiveOperation && (
              <MessageBar
                intent='info'
                icon={getFluentIcon('Archive')}
                className={styles.archiveInfo}
              >
                <div>
                  {strings.ArchiveStatusTotalCount}
                  <br />
                  {archiveOperation.documentCount > 0 && (
                    <span>
                      {format(strings.ArchiveStatusDocumentCount, archiveOperation.documentCount)}
                    </span>
                  )}
                  {archiveOperation.documentCount > 0 && archiveOperation.listCount > 0 && (
                    <span>, </span>
                  )}
                  {archiveOperation.listCount > 0 && (
                    <span>
                      {format(strings.ArchiveStatusListCount, archiveOperation.listCount)}
                    </span>
                  )}
                </div>
              </MessageBar>
            )}

            <div className={styles.actions}>
              {!isEmpty(phase.checklistData.items) && (
                <Button
                  as='a'
                  appearance='subtle'
                  icon={<Icons.TaskList />}
                  title={strings.PhaseChecklistLinkText}
                  href={phase.getFilteredPhaseChecklistViewUrl(
                    `${context.props.webAbsoluteUrl}/${resource.Lists_PhaseChecklist_Url}`
                  )}
                >
                  <span className={styles.label}>{strings.PhaseChecklistLinkText}</span>
                </Button>
              )}
              {context.state.data.userHasChangePhasePermission && (
                <Button
                  appearance='subtle'
                  icon={<Icons.CheckboxArrowRight />}
                  title={
                    phase.id === context.state.data?.currentPhase?.id ? currentText : changeText
                  }
                  onClick={() => context.dispatch(CHANGE_PHASE())}
                  // Focusable while disabled, so the keyboard and a screen reader reach the reason
                  // in its title.
                  disabledFocusable={phase.id === context.state.data?.currentPhase?.id}
                >
                  <span className={styles.label}>{changeText}</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </FluentProvider>
    </IdPrefixProvider>
  )
}

export * from './types'
