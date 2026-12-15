import { ListGrid, LoadingSkeleton } from 'pp365-shared-library'
import { UserMessage } from 'pp365-shared-library/lib/components/UserMessage'
import * as strings from 'ProjectWebPartsStrings'
import React, { FC } from 'react'
import { StatusElement } from '../../StatusElement'
import { BaseSection } from '../BaseSection/BaseSection'
import { useListSection } from './useListSection'

/** Displays a report section's list items, totals and loading or error state. */
export const ListSection: FC = () => {
  const { state, errorMessage, items, columns, summation, shouldRenderList } = useListSection()

  /**
   * Render content for the List section. Handles potential errors and renders the list of items.
   */
  const renderList = () => {
    if (state.error)
      return <UserMessage title={strings.ErrorTitle} text={errorMessage} intent='error' />
    if (!state.isDataLoaded) return <LoadingSkeleton />
    // The v8 list was justified, so the columns share the section's width, and a note shows in
    // full; the shared table carries the list typography the sections are meant to have.
    return (
      <ListGrid
        items={items}
        columns={columns}
        selectionMode='none'
        justified
        wrapMultiline
        embedded
      />
    )
  }

  return (
    <BaseSection>
      <StatusElement summation={summation} asHeading />
      {(shouldRenderList || state.error) && renderList()}
    </BaseSection>
  )
}
