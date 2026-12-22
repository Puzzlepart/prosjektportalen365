import { IListColumn, ProjectExtension } from 'pp365-shared-library'
import { useState } from 'react'
import { useProjectSetupDialogContext } from '../context'
import { ON_EXTENSIONS_CHANGED } from '../reducer'
import { getSelectedCountText } from '../selectedCountText'
import { useSearchAnnouncement } from '../useSearchAnnouncement'
import { useSectionList } from '../useSectionList'
import { IN_TEMPLATE_FIELD, inTemplateText } from '../templateColumn'
import { useColumns } from './useColumns'

/** An extension's text in a column. */
const extensionText = (item: ProjectExtension, column: IListColumn) =>
  String((item as Record<string, any>)?.[column.fieldName] ?? '')

/**
 * Filters and ranks available extensions while retaining mandatory selections. The list keeps the
 * ranked order until its column menu sorts it (`useSectionList`).
 */
export function useExtensionsSection() {
  const context = useProjectSetupDialogContext()
  const [searchTerm, setSearchTerm] = useState('')

  const cloud = context.state.selectedTemplate?.isCloudTemplate
    ? context.state.resolvedCloudTemplate
    : undefined
  const allItems = (cloud ? cloud.extensions : context.props.data.extensions).filter(
    (ext) => !ext.hidden
  )

  const mandatoryKeys = new Set(
    allItems
      .filter((item) => item.isMandatoryForTemplate(context.state.selectedTemplate))
      .map((item) => String(item.key))
  )

  const selectedKeys = new Set(context.state.selectedExtensions.map((e) => String(e.key)))

  const rank = (item: { key: string | number }) =>
    mandatoryKeys.has(String(item.key)) ? 0 : selectedKeys.has(String(item.key)) ? 1 : 2
  const sortedItems = [...allItems].sort(
    (a, b) => rank(a) - rank(b) || a.text.localeCompare(b.text, 'nb')
  )

  const items = searchTerm
    ? sortedItems.filter(
        (item) =>
          item.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
          selectedKeys.has(String(item.key))
      )
    : sortedItems

  // What the selected template sets in its Maloppsett row; a cloud template's own extensions all.
  const templateKeys = new Set(
    allItems
      .filter((item) => !!cloud || !!context.state.selectedTemplate?.extensions?.includes(item.id))
      .map((item) => String(item.key))
  )
  const columns = useColumns(mandatoryKeys, templateKeys)
  const list = useSectionList(items, columns, (item, column) =>
    column.fieldName === IN_TEMPLATE_FIELD
      ? inTemplateText(templateKeys.has(String(item.key)))
      : extensionText(item, column)
  )

  const onSelectionChange = (selected: ProjectExtension[]) => {
    const newSelection = new Set(selected.map((item) => String(item.key)))
    mandatoryKeys.forEach((key) => newSelection.add(key))
    const selectedItems = allItems.filter((item) => newSelection.has(String(item.key)))
    context.dispatch(ON_EXTENSIONS_CHANGED(selectedItems))
  }

  // Hidden selections are applied but never listed, so they are not counted.
  const visibleSelectedCount = context.state.selectedExtensions.filter(
    (item) => !item.hidden
  ).length

  const selectedCountText = getSelectedCountText(visibleSelectedCount)
  useSearchAnnouncement(searchTerm, items.length, allItems.length)

  return {
    list,
    // The table selects and locks by the items it shows.
    selectedItems: list.items.filter((item) => selectedKeys.has(String(item.key))),
    onSelectionChange,
    searchTerm,
    onSearch: setSearchTerm,
    selectedCountText,
    // What the template requires stays selected; Tab into the list starts after it.
    lockedItems: list.items.filter((item) => mandatoryKeys.has(String(item.key)))
  }
}
