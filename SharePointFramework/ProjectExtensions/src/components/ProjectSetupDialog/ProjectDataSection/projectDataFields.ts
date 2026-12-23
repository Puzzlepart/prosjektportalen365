import { DisplayMode } from '@microsoft/sp-core-library'
import { EditableSPField } from 'pp365-shared-library'

/**
 * The site's address ties the row to the site being set up: the tab does not show it, and its
 * form does not let it change.
 */
export const PROJECT_DATA_HIDDEN_FIELDS = ['GtSiteUrl']

/** The field types the shared form has a control for. */
const EDITABLE_TYPES = new Set([
  'Boolean',
  'Choice',
  'Currency',
  'DateTime',
  'Lookup',
  'MultiChoice',
  'Note',
  'Number',
  'TaxonomyFieldType',
  'TaxonomyFieldTypeMulti',
  'Text',
  'URL',
  'User',
  'UserMulti'
])

/**
 * The fields the tab shows: those its form lets the user fill in, which have a value, as the
 * project information leaves out a project's empty properties.
 *
 * @param fields The fields of the row's content type, with the row's values set
 */
export function shownProjectDataFields(fields: EditableSPField[]): EditableSPField[] {
  return fields.filter(
    (field) =>
      EDITABLE_TYPES.has(field.type) &&
      field.isVisible(DisplayMode.Edit) &&
      !PROJECT_DATA_HIDDEN_FIELDS.includes(field.internalName) &&
      !field.isEmpty
  )
}
