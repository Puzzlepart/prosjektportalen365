import { SPDataAdapter } from 'data'
import { SPFolder } from 'pp365-shared-library'
import strings from 'ProjectExtensionsStrings'
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { TemplateSelectorContext } from '../../../extensions/templateSelector/context'
import { DocumentTemplateDialogContext } from '../context'
import { IFolderNavigationItem } from '../FolderNavigation'
import { BROWSE_FOLDER, OPEN_LIBRARY, SELECT_FOLDER, SHOW_LIBRARIES } from '../reducer'
import { useFolderFocus } from '../useFolderFocus'
import columns from './columns'

/** Loads target folders and keeps navigation and selection in the dialog's shared state. */
export function useTargetFolderScreen() {
  const context = useContext(TemplateSelectorContext)
  const { state, dispatch } = useContext(DocumentTemplateDialogContext)
  const { browse } = state
  const [folders, setFolders] = useState<SPFolder[]>(() =>
    browse.libraries ? context.libraries : browse.folder ? [] : (browse.library?.folders ?? [])
  )

  useEffect(() => {
    if (browse.libraries) setFolders(context.libraries)
    else if (!browse.folder) setFolders(browse.library?.folders ?? [])
    else void SPDataAdapter.getFolders(browse.folder).then(setFolders)
  }, [browse.libraries, browse.folder, browse.library])

  const onFolderClick = useCallback(
    (folder: SPFolder) => {
      dispatch(
        folder.isLibrary ? OPEN_LIBRARY({ library: folder }) : BROWSE_FOLDER({ folder: folder.url })
      )
    },
    [dispatch]
  )

  // Built once: the column keys are generated, and a new set on every render would reset the
  // table's column state.
  const listColumns = useMemo(() => columns({ onFolderClick }), [onFolderClick])

  const sortedFolders = useMemo(
    () => [...folders].sort((a, b) => (a.name > b.name ? 1 : -1)),
    [folders]
  )
  const containerRef = useRef<HTMLDivElement>(null)
  useFolderFocus(browse.folder ?? '', containerRef)

  const navigationItems: IFolderNavigationItem[] | undefined =
    context.libraries?.length > 1
      ? [{ key: '_', text: strings.Library, onClick: () => dispatch(SHOW_LIBRARIES()) }]
      : undefined

  return {
    containerRef,
    browse,
    folders: sortedFolders,
    columns: listColumns,
    navigationItems,
    isEmptyFolder: folders.length === 0 && !browse.libraries,
    browseFolder: (folder: string) => dispatch(BROWSE_FOLDER({ folder })),
    // The table holds one folder, by the object it shows.
    selectedItems: sortedFolders.filter((folder) => folder.url === browse.selectedFolder),
    onSelectionChange: (selected: SPFolder[]) =>
      dispatch(SELECT_FOLDER({ folder: selected[0]?.url }))
  }
}
