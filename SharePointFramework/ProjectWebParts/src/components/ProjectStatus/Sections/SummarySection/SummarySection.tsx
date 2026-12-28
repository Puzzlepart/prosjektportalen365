import { stringIsNullOrEmpty } from '@pnp/core'
import { conditionalClassName as className } from 'pp365-shared-library/lib/util'
import React, { FC } from 'react'
import { pick } from 'underscore'
import { ProjectInformation } from '../../../ProjectInformation'
import { useProjectStatusContext } from '../../../ProjectStatus/context'
import { StatusElement } from '../../StatusElement'
import { BaseSection } from '../BaseSection/BaseSection'
import { SectionContext } from '../context'
import { sectionContainsScopeTokens } from '../scopeTokens'
import { useCreateContextValue } from '../useCreateContextValue'
import styles from './SummarySection.module.scss'
import { ISummarySectionProps } from './types'

/** Summarizes report statuses alongside the project's information. */
export const SummarySection: FC<ISummarySectionProps> = (props) => {
  const context = useProjectStatusContext()
  const createContextValue = useCreateContextValue({})
  const hasSelectedScope = !stringIsNullOrEmpty((context.state.selectedScope ?? '').trim())

  /**
   * Render status elements where `ctxValue.headerProps.value` is set. The section
   * for **GtOverallStatus** holds its text as the comment instead, and is left out
   * when that is empty. Sections whose configuration
   * contains scope tokens are hidden for the default report series.
   */
  function renderStatusElements() {
    return context.state.data.sections.map((sec, idx) => {
      const ctxValue = createContextValue(sec)
      const shouldRender =
        sec.showInStatusSection &&
        (!sectionContainsScopeTokens(sec) || hasSelectedScope) &&
        (ctxValue.headerProps.value ||
          (sec.fieldName === 'GtOverallStatus' && ctxValue.headerProps.comment))
      return shouldRender ? (
        <SectionContext.Provider key={idx} value={ctxValue}>
          <div
            key={idx}
            className={className([
              styles.statusElement,
              props.iconsOnly ? styles.iconsOnly : styles.halfWidth
            ])}
          >
            <StatusElement {...pick(props, 'iconSize', 'truncateComment', 'iconsOnly')} />
          </div>
        </SectionContext.Provider>
      ) : null
    })
  }

  return (
    <BaseSection {...props}>
      <div className={styles.summarySection}>
        {props.showProjectInformation && (
          // The published snapshot puts the project title at the top of this column, see
          // `SNAPSHOT_TITLE_ANCHOR` in useCaptureReportSnapshot.
          <div className={styles.projectInformation} data-snapshot-title-anchor=''>
            <ProjectInformation
              {...pick(context.props, 'siteId', 'webAbsoluteUrl', 'spfxContext')}
              page='ProjectStatus'
              hideAllActions
              hideStatusReport
            />
          </div>
        )}
        <div
          className={className([
            styles.statusElements,
            !props.showProjectInformation && styles.fullWidth
          ])}
        >
          <div className={styles.container} dir='ltr'>
            <div className={className([styles.row, props.iconsOnly ? styles.iconsOnly : ''])}>
              {renderStatusElements()}
            </div>
          </div>
        </div>
      </div>
    </BaseSection>
  )
}
