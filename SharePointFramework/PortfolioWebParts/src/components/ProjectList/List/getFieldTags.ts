import { ProjectListModel } from 'pp365-shared-library'

/**
 * The tags a project shows for a field, read as the cell, the sort and the grouping all read them:
 * the field's text split on semicolons, else its text field's (`<field>Text`). A term field comes
 * from the hub as an empty list with its terms' labels in the text field; read with `||`, the empty
 * list was taken for the value, and the sort and the grouping saw no tags («Ikke satt» for every
 * project grouped by `Tjenesteområde` or `Prosjekttype`).
 *
 * @param item The project
 * @param field The field's internal name
 */
export function getFieldTags(item: ProjectListModel, field: string): string[] {
  if (!field || !item?.data) return []
  const split = (value: unknown) =>
    typeof value === 'string'
      ? value
          .split(';')
          .map((tag) => tag.trim())
          .filter(Boolean)
      : []
  const tags = split(item.data[field])
  return tags.length ? tags : split(item.data[`${field}Text`])
}
