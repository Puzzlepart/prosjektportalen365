import { TemplateItem } from 'models'
import strings from 'ProjectExtensionsStrings'
import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { TemplateSelectorContext } from '../../../extensions/templateSelector/context'
import { DocumentTemplateDialogContext } from '../context'
import { SELECTION_CHANGED } from '../reducer'
import { useFolderFocus } from '../useFolderFocus'
import { usePickerList } from '../usePickerList'
import columns from './columns'
import { templateCompareFor, templateText } from './templateText'

/** Whether a template is a folder, kept before the files however the list is sorted. */
const isFolder = (item: TemplateItem) => item.isFolder

/** The fields the filter panel offers: the type and the phase. */
const FILTER_FIELDS = ['fileType', 'phase']

/**
 * Manages template-folder navigation, the dialog's template selection, and the list as every list
 * has it (`usePickerList`): a search box, filters on the type and the phase, and the column menu.
 */
export function useSelectScreen() {
  const context = useContext(TemplateSelectorContext)
  const { state, dispatch } = useContext(DocumentTemplateDialogContext)
  const [folder, setFolder] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const templates = useMemo(
    () =>
      (context.templates ?? [])
        .filter((item) => (folder ? folder === item.parentFolderUrl : item.level === 1))
        .sort((a, b) => (a.name > b.name ? 1 : -1))
        .sort((a, b) => (a.isFolder === b.isFolder ? 0 : a.isFolder ? -1 : 1)),
    [context.templates, folder]
  )

  // Built once: the column keys are generated, and a new set on every render would reset the
  // table's column state. The folder setter is a state setter, which is stable.
  const listColumns = useMemo(
    () => columns({ setFolder: ({ serverRelativeUrl }) => setFolder(serverRelativeUrl) }),
    []
  )

  const list = usePickerList({
    items: templates,
    columns: listColumns,
    textOf: templateText,
    compareFor: templateCompareFor,
    isFolder,
    searchPlaceholder: strings.DocumentTemplateSearchPlaceholder,
    filterFields: FILTER_FIELDS
  })

  useFolderFocus(folder, containerRef)

  const isFirstRender = useRef(true)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    dispatch(SELECTION_CHANGED({ selected: [] }))
  }, [folder])

  return {
    containerRef,
    templateLibrary: context.templateLibrary,
    folder,
    setFolder,
    list,
    // The table selects by the objects it shows.
    selectedItems: templates.filter((template) =>
      state.selected.some((item) => item.id === template.id)
    ),
    onSelectionChange: (selected: TemplateItem[]) => dispatch(SELECTION_CHANGED({ selected })),
    onRowDoubleClick: (item: TemplateItem) => {
      if (item.isFolder) setFolder(item.serverRelativeUrl)
    }
  }
}
