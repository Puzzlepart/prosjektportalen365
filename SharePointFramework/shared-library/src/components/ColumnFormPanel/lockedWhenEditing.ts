import strings from 'SharedLibraryStrings'
import { format } from '../../util/format'

/**
 * A column form field's description, which says when the field cannot change: for a column that
 * exists (WCAG 3.3.2).
 *
 * @param description The field's description
 * @param isEditing Whether the column exists
 */
export function lockedWhenEditing(description: string, isEditing: boolean): string {
  return isEditing
    ? format(
        strings.ColumnFormFieldLockedDescription,
        description,
        strings.ColumnFormFieldLockedText
      )
    : description
}
