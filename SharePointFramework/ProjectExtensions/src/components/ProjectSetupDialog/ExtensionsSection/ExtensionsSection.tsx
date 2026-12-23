import { SearchBox } from '@fluentui/react-components'
import strings from 'ProjectExtensionsStrings'
import {
  ListGrid,
  ListGridColumnMenu,
  getFluentIcon,
  getSearchBoxDismissProps
} from 'pp365-shared-library'
import React from 'react'
import { ProjectSetupDialogSectionComponent } from '../types'
import styles from './ExtensionsSection.module.scss'
import { useExtensionsSection } from './useExtensionsSection'

/**
 * Section for selection of project extensions.
 */
export const ExtensionsSection: ProjectSetupDialogSectionComponent = () => {
  const {
    list,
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
        items={list.items}
        columns={list.columns}
        groups={list.groups}
        groupedBy={list.groupedBy}
        onColumnHeaderClick={list.openMenu}
        onColumnHeaderContextMenu={list.openMenu}
        headerOpensMenu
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
      <ListGridColumnMenu {...list.menuProps} />
    </div>
  )
}
