import { ListGrid, UserMessage } from 'pp365-shared-library'
import strings from 'ProjectExtensionsStrings'
import React, { FC } from 'react'
import { FolderNavigation } from '../FolderNavigation'
import styles from './TargetFolderScreen.module.scss'
import { useTargetFolderScreen } from './useTargetFolderScreen'

/**
 * The screen where the user picks where the copies go: the library's folders, navigation into
 * them, and the other libraries when the site has several. Its buttons are the dialog's footer.
 */
export const TargetFolderScreen: FC = () => {
  const {
    containerRef,
    browse,
    folders,
    columns,
    navigationItems,
    isEmptyFolder,
    browseFolder,
    selectedItems,
    onSelectionChange
  } = useTargetFolderScreen()
  return (
    <div className={styles.root} ref={containerRef}>
      <UserMessage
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
          <ListGrid
            items={folders}
            columns={columns}
            getRowId={(item) => item.url}
            getRowName={(item) => item.name}
            selectionMode='single'
            selectedItems={selectedItems}
            onSelectionChange={onSelectionChange}
            enterAtFirstRow
            justified
            embedded
          />
        )}
      </div>
    </div>
  )
}

TargetFolderScreen.displayName = 'TargetFolderScreen'
