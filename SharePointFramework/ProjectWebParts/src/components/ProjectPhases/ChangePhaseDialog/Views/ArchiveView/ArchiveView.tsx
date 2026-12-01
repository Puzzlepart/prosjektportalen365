import { Button } from '@fluentui/react-components'
import { ArrowClockwise24Regular } from '@fluentui/react-icons'
import * as strings from 'ProjectWebPartsStrings'
import { UserMessage } from 'pp365-shared-library'
import React, { FC } from 'react'
import { ArchiveSelection } from '../../../../ArchiveDialog/ArchiveSelection/ArchiveSelection'
import { useArchiveView } from './useArchiveView'

/**
 * Change-phase dialog view that lets the user pick which documents and lists to archive as part
 * of the transition. It reads them fresh when it opens and shows a failed read with «Prøv igjen»
 * rather than nothing to archive; the shared {@link ArchiveSelection} filters by phase and reports
 * the selection.
 */
export const ArchiveView: FC = () => {
  const {
    documents,
    lists,
    history,
    currentPhaseId,
    initialSelection,
    isLoading,
    error,
    retry,
    onConfigurationChange
  } = useArchiveView()
  if (error) {
    return (
      <UserMessage intent='error' title={strings.ArchiveDataErrorText}>
        <Button
          size='small'
          appearance='primary'
          icon={<ArrowClockwise24Regular />}
          onClick={retry}
        >
          {strings.ArchiveRetryText}
        </Button>
      </UserMessage>
    )
  }
  return (
    <ArchiveSelection
      documents={documents}
      lists={lists}
      history={history}
      currentPhaseId={currentPhaseId}
      initialSelection={initialSelection}
      isLoading={isLoading}
      onConfigurationChange={onConfigurationChange}
    />
  )
}
