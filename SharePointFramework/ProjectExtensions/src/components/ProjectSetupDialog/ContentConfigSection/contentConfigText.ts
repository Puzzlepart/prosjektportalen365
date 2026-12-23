import { ContentConfig, ContentConfigType, IListColumn } from 'pp365-shared-library'
import resource from 'SharedResources'

/**
 * The name of a list content configuration's content type, as the hub's list «Listeinnhold» names
 * it: «Listeinnhold», «Planneroppgaver» or «Tidslinjeelementer».
 *
 * @param item The configuration
 */
export function contentTypeName(item: ContentConfig): string {
  switch (item.type) {
    case ContentConfigType.Planner:
      return resource.ContentTypes_PlannerTasks_Name
    case ContentConfigType.Timeline:
      return resource.ContentTypes_TimelineElements_Name
    default:
      return resource.ContentTypes_ListContent_Name
  }
}

/**
 * The text a configuration shows in a column, which the groups read: the content type's name, else
 * the field.
 *
 * @param item The configuration
 * @param column The column
 */
export function contentConfigText(item: ContentConfig, column: IListColumn): string {
  if (column.fieldName === 'contentType') return contentTypeName(item)
  return String((item as Record<string, any>)?.[column.fieldName] ?? '')
}
