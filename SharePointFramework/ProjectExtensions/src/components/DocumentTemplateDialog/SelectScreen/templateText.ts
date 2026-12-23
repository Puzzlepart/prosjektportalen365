import { IListColumn, format } from 'pp365-shared-library'
import strings from 'ProjectExtensionsStrings'
import { TemplateItem } from 'models'

/** The file types named by their program, by extension. */
const FILE_TYPES: Record<string, () => string> = {
  doc: () => strings.FileTypeWordLabel,
  docx: () => strings.FileTypeWordLabel,
  dotx: () => strings.FileTypeWordLabel,
  xls: () => strings.FileTypeExcelLabel,
  xlsx: () => strings.FileTypeExcelLabel,
  xltx: () => strings.FileTypeExcelLabel,
  ppt: () => strings.FileTypePowerPointLabel,
  pptx: () => strings.FileTypePowerPointLabel,
  potx: () => strings.FileTypePowerPointLabel,
  pdf: () => strings.FileTypePdfLabel
}

/**
 * A template's type, as the type column shows it and the filter offers it: a folder, the program a
 * file opens in («Word-dokument»), or its extension («CSV-fil»).
 *
 * @param item The template
 */
export function templateType(item: TemplateItem): string {
  if (item.isFolder) return strings.FileTypeFolderLabel
  const extension = item.fileExtension?.toLowerCase()
  const named = FILE_TYPES[extension]
  if (named) return named()
  return extension && extension !== item.name.toLowerCase()
    ? format(strings.FileTypeOtherLabel, extension.toUpperCase())
    : ''
}

/**
 * The text a template shows in a column, which the search, the filters and the groups read.
 *
 * @param item The template
 * @param column The column
 */
export function templateText(item: TemplateItem, column: IListColumn): string {
  if (column.fieldName === 'fileType') return templateType(item)
  return String(item?.[column.fieldName as keyof TemplateItem] ?? '')
}

/**
 * A template column's own order: «Endret» by the time, which its text (a weekday and a date) does
 * not sort by, and the type by its name.
 *
 * @param column The column
 */
export function templateCompareFor(column: IListColumn) {
  if (column.fieldName === 'modified') {
    return (a: TemplateItem, b: TemplateItem) => (a.modifiedTime || 0) - (b.modifiedTime || 0)
  }
  if (column.fieldName === 'fileType') {
    return (a: TemplateItem, b: TemplateItem) =>
      templateType(a).localeCompare(templateType(b), 'nb')
  }
  return undefined
}
