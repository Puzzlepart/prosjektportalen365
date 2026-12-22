import { ListGrid, ListGridColumnMenu, ListHeader, UserMessage } from 'pp365-shared-library'
import strings from 'ProjectExtensionsStrings'
import React, { FC } from 'react'
import { FolderNavigation } from '../FolderNavigation'
import dialogStyles from '../DocumentTemplateDialog.module.scss'
import styles from './TargetFolderScreen.module.scss'
import { useTargetFolderScreen } from './useTargetFolderScreen'

/**
 * The screen where the user picks where the copies go: the library's folders, navigation into
 * them, and the other libraries when the site has several, with a search box and the column menu
 * (sort, width). Its buttons are the dialog's footer.
 */
export const TargetFolderScreen: FC = () => {
  const {
    containerRef,
    browse,
    list,
    navigationItems,
    isEmptyFolder,
    browseFolder,
    selectedItems,
    onSelectionChange
  } = useTargetFolderScreen()
  return (
    <div className={styles.root} ref={containerRef}>
      <UserMessage
        className={dialogStyles.infoMessage}
        title={strings.DocumentTemplateDialogScreenTargetFolderInfoTitle}
        text={strings.DocumentTemplateDialogScreenTargetFolderInfoMessage}
      />
      <FolderNavigation
        items={navigationItems}
        root={browse.library?.name}
        currentFolder={browse.libraries ? undefined : browse.folder}
        setFolder={browseFolder}
      />
      <div className={styles.folders}>
        {isEmptyFolder ? (
          <UserMessage text={strings.NoFoldersAvailableText} intent='info' />
        ) : (
          <>
            <ListHeader searchBox={list.searchBox} embedded />
            <ListGrid
              items={list.items}
              columns={list.columns}
              onColumnHeaderClick={list.openMenu}
              onColumnHeaderContextMenu={list.openMenu}
              headerOpensMenu
              getRowId={(item) => item.url}
              getRowName={(item) => item.name}
              selectionMode='single'
              selectedItems={selectedItems}
              onSelectionChange={onSelectionChange}
              enterAtFirstRow
              justified
              embedded
            />
            <ListGridColumnMenu {...list.menuProps} />
          </>
        )}
      </div>
    </div>
  )
}

TargetFolderScreen.displayName = 'TargetFolderScreen'
