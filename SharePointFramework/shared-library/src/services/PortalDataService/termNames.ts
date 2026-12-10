/**
 * A term value as SharePoint's REST API gives it for a list item. Its `Label` is not the term's
 * name but its number in the site's hidden list of terms, as `WssId` is.
 */
export interface IListItemTermValue {
  Label?: string
  TermGuid: string
  WssId: number
}

/**
 * The title of the hidden list of the terms a site's items use, with their names by number
 * (`WssId`). It has the same title in every language.
 */
export const TAXONOMY_HIDDEN_LIST_TITLE = 'TaxonomyHiddenList'

function isTermValue(value: unknown): value is IListItemTermValue {
  return (
    !!value &&
    typeof value === 'object' &&
    typeof (value as IListItemTermValue).TermGuid === 'string' &&
    typeof (value as IListItemTermValue).WssId === 'number'
  )
}

/**
 * The term values of a field value: one for a field with one term, one for each term of a field
 * with several, and none for a value that is not a term value.
 *
 * @param value A field value as the REST API gives it
 */
export function termValuesOf(value: unknown): IListItemTermValue[] {
  const results = (value as { results?: unknown[] })?.results
  const values = Array.isArray(value) ? value : Array.isArray(results) ? results : [value]
  return values.length > 0 && values.every(isTermValue) ? values : []
}

/**
 * The numbers of the terms in the items' fields, in the site's hidden list of terms.
 *
 * @param items List items as the REST API gives them
 */
export function termNumbersOf(items: Record<string, any>[]): number[] {
  const numbers = new Set<number>()
  for (const item of items) {
    for (const value of Object.values(item)) {
      for (const term of termValuesOf(value)) {
        if (term.WssId > 0) numbers.add(term.WssId)
      }
    }
  }
  return Array.from(numbers)
}

/**
 * The items with the names of their terms as the texts of their term fields (`FieldValuesAsText`):
 * read as a list, with its texts expanded, SharePoint gives a term field's number as its text, and
 * a form showed the number. A field with a term whose name is not known keeps the text it has.
 *
 * @param items List items with their texts
 * @param names The terms' names, by their number in the site's hidden list of terms
 */
export function withTermNames<T extends Record<string, any>>(
  items: T[],
  names: Map<number, string>
): T[] {
  if (names.size === 0) return items
  return items.map((item) => {
    let texts: Record<string, any> = null
    for (const [key, value] of Object.entries(item)) {
      const terms = termValuesOf(value)
      if (terms.length === 0) continue
      const termNames = terms.map((term) => names.get(term.WssId))
      if (termNames.some((name) => !name)) continue
      texts = { ...(texts ?? item.FieldValuesAsText), [key]: termNames.join(';') }
    }
    return texts ? { ...item, FieldValuesAsText: texts } : item
  })
}
