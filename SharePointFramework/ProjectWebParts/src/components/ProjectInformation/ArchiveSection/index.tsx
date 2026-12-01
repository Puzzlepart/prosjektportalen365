import strings from 'ProjectWebPartsStrings'
import React, { FC } from 'react'
import { Button, useRestoreFocusTarget } from '@fluentui/react-components'
import { WebPartTitle, getFluentIcon } from 'pp365-shared-library'
import { useProjectInformationContext } from '../context'
import { OPEN_DIALOG } from '../reducer'
import { ArchiveStatus } from '../ArchiveStatus'
import { archiveMode } from '../archiveMode'

/**
 * Archive section in `ProjectInformation`. Renders a header, a "Start arkivering"-button
 * that opens the manual archive dialog, and the `ArchiveStatus` history component.
 *
 * Rendered as `archiveMode` says: all of it with `useArchive`, the header and the status alone on
 * a page that showed the status with the old switch, and nothing otherwise.
 */
export const ArchiveSection: FC = () => {
  const context = useProjectInformationContext()
  // The dialog opens from state after the click, so the button is marked as where Fluent gives
  // the focus back when it closes (WCAG 2.4.3).
  const restoreFocusTarget = useRestoreFocusTarget()
  const mode = archiveMode(context.props)
  if (mode === 'off') return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <WebPartTitle
        title={strings.ArchiveSectionTitle}
        description={strings.ArchiveSectionDescription}
        headingLevel={3}
      />
      {mode === 'full' && (
        <Button
          appearance='subtle'
          icon={getFluentIcon('Archive')}
          iconPosition='before'
          onClick={() => context.dispatch(OPEN_DIALOG('ArchiveDialog'))}
          style={{ alignSelf: 'flex-start', justifyContent: 'flex-start' }}
          aria-haspopup='dialog'
          {...restoreFocusTarget}
        >
          {strings.ArchiveStartButtonLabel}
        </Button>
      )}
      <ArchiveStatus />
    </div>
  )
}
