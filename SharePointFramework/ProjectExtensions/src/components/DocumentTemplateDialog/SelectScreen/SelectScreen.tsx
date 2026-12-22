import { ListGrid, ListGridColumnMenu, ListHeader, UserMessage, format } from 'pp365-shared-library'
import strings from 'ProjectExtensionsStrings'
import React, { FC } from 'react'
import styles from '../DocumentTemplateDialog.module.scss'
import { FolderNavigation } from '../FolderNavigation'
import { useSelectScreen } from './useSelectScreen'

/**
 * The screen where the user picks templates from the template library, folder by folder, in a list
 * as every list is: a search box and filters on the type and the phase above it, and the column
 * menu on a header's click (sort, group, width).
 */
export const SelectScreen: FC = () => {
  const {
    containerRef,
    templateLibrary,
    folder,
    setFolder,
    list,
    selectedItems,
    onSelectionChange,
    onRowDoubleClick
  } = useSelectScreen()
  return (
    <div ref={containerRef}>
      <UserMessage
        className={styles.infoMessage}
        title={strings.DocumentTemplateDialogScreenSelectInfoTitle}
        text={format(
          strings.DocumentTemplateDialogScreenSelectInfoMessage,
          templateLibrary.url,
          templateLibrary.title
        )}
      />
      <FolderNavigation root={templateLibrary.title} currentFolder={folder} setFolder={setFolder} />
      <ListHeader
        searchBox={list.searchBox}
        farMenuItems={list.farMenuItems}
        filterPanelProps={list.filterPanelProps}
        embedded
      />
      <ListGrid
        items={list.items}
        columns={list.columns}
        groups={list.groups}
        groupedBy={list.groupedBy}
        onColumnHeaderClick={list.openMenu}
        onColumnHeaderContextMenu={list.openMenu}
        headerOpensMenu
        getRowId={(item) => item.id}
        getRowName={(item) => item.name}
        selectedItems={selectedItems}
        onSelectionChange={onSelectionChange}
        onRowDoubleClick={onRowDoubleClick}
        enterAtFirstRow
        justified
        embedded
      />
      <ListGridColumnMenu {...list.menuProps} />
    </div>
  )
}

SelectScreen.displayName = 'SelectScreen'
