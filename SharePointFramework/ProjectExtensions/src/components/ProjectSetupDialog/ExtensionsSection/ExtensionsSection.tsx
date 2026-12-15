import { SearchBox } from '@fluentui/react-components'
import strings from 'ProjectExtensionsStrings'
import { ListGrid, getFluentIcon, getSearchBoxDismissProps } from 'pp365-shared-library'
import React from 'react'
import { ProjectSetupDialogSectionComponent } from '../types'
import styles from './ExtensionsSection.module.scss'
import { useExtensionsSection } from './useExtensionsSection'

/**
 * Section for selection of project extensions.
 */
export const ExtensionsSection: ProjectSetupDialogSectionComponent = () => {
  const {
    items,
    columns,
    onColumnHeaderClick,
    selectedItems,
    onSelectionChange,
    searchTerm,
    onSearch,
    selectedCountText,
    lockedItems
  } = useExtensionsSection()

  return (
    <div className={styles.root}>
      <div className={styles.commands}>
        <div className={styles.search}>
          <SearchBox
            dismiss={getSearchBoxDismissProps()}
            placeholder={strings.ExtensionsSectionSearchPlaceholder}
            aria-label={strings.ExtensionsSectionSearchLabel}
            value={searchTerm}
            onChange={(_, { value }) => onSearch(value)}
            size='large'
            appearance='filled-lighter'
            className={styles.searchBox}
            contentAfter={{ onClick: () => onSearch('') }}
          />
        </div>
        <span className={styles.selectedCount} role='status'>
          {getFluentIcon('CheckmarkCircle', { size: 20 })}
          {selectedCountText}
        </span>
      </div>
      <ListGrid
        items={items}
        columns={columns}
        onColumnHeaderClick={onColumnHeaderClick}
        getRowId={(item) => String(item.key)}
        getRowName={(item) => item.text}
        selectedItems={selectedItems}
        onSelectionChange={onSelectionChange}
        lockedItems={lockedItems}
        enterAtFirstRow
        justified
        wrapMultiline
        embedded
      />
    </div>
  )
}
