import { SPDataAdapter } from 'data'
import { SPFolder } from 'pp365-shared-library'
import strings from 'ProjectExtensionsStrings'
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { TemplateSelectorContext } from '../../../extensions/templateSelector/context'
import { DocumentTemplateDialogContext } from '../context'
import { IFolderNavigationItem } from '../FolderNavigation'
import { BROWSE_FOLDER, OPEN_LIBRARY, SELECT_FOLDER, SHOW_LIBRARIES } from '../reducer'
import { useFolderFocus } from '../useFolderFocus'
import { usePickerList } from '../usePickerList'
import columns from './columns'

/** A folder's text, its name, which the search and the sort read. */
const folderText = (folder: SPFolder) => folder.name ?? ''

/** The folders by name in Norwegian order. */
const compareFor = () => (a: SPFolder, b: SPFolder) =>
  folderText(a).localeCompare(folderText(b), 'nb')

/**
 * Loads target folders and keeps navigation and selection in the dialog's shared state, the list
 * with a search box and the column menu.
 */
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
  // The list as every list has it (`usePickerList`): a search box and the column menu (sort,
  // width); no filters, as a folder has nothing but its name.
  const list = usePickerList({
    items: sortedFolders,
    columns: listColumns,
    textOf: folderText,
    compareFor,
    searchPlaceholder: strings.TargetFolderSearchPlaceholder
  })
  const containerRef = useRef<HTMLDivElement>(null)
  useFolderFocus(browse.folder ?? '', containerRef)

  const navigationItems: IFolderNavigationItem[] | undefined =
    context.libraries?.length > 1
      ? [{ key: '_', text: strings.Library, onClick: () => dispatch(SHOW_LIBRARIES()) }]
      : undefined

  return {
    containerRef,
    browse,
    list,
    navigationItems,
    isEmptyFolder: folders.length === 0 && !browse.libraries,
    browseFolder: (folder: string) => dispatch(BROWSE_FOLDER({ folder })),
    // The table holds one folder, by the object it shows.
    selectedItems: sortedFolders.filter((folder) => folder.url === browse.selectedFolder),
    onSelectionChange: (selected: SPFolder[]) =>
      dispatch(SELECT_FOLDER({ folder: selected[0]?.url }))
  }
}
