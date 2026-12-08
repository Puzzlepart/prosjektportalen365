import { get } from '@microsoft/sp-lodash-subset'
import _ from 'lodash'
import { IListColumn } from '../../types'
import { IFilterProps } from './Filter/types'

/**
 * Exclusive distinct-value limit, keeping generated filters small enough to use.
 */
const MAX_FILTER_VALUES = 100

/**
 * Fields never offered as a filter: the id and the item's metadata.
 */
const METADATA_FIELDS = ['ID', 'Modified', 'Created', 'Author', 'Editor']

/**
 * The filters a list offers, built from its rows: one per column with 2 to 99 distinct non-empty
 * values, sorted the Norwegian way. A multi-value field (`a;b`) gives a value per part, a lookup
 * (`1;#Alfa`) a value per pair, named by its title, and a person (`mail | name | id`) is named by
 * the name. The id, the metadata, long text (`Description`, `Notes`) and `nonFilterableColumns`
 * get none.
 *
 * @param items The list's rows
 * @param columns The list's columns, a filter keyed by each one's `fieldName` (or `key`)
 * @param nonFilterableColumns Field names that never get a filter
 */
export function generateFilters(
  items: Record<string, any>[] | undefined,
  columns: IListColumn[] | undefined,
  nonFilterableColumns?: string[]
): IFilterProps[] {
  if (!items?.length || !columns?.length) {
    return []
  }

  const filters: IFilterProps[] = []

  const filterableColumns = columns.filter((column) => {
    const fieldName = column.fieldName || column.key

    if (nonFilterableColumns && nonFilterableColumns.includes(fieldName)) {
      return false
    }

    if (METADATA_FIELDS.includes(fieldName)) {
      return false
    }

    if (fieldName.includes('Description') || fieldName.includes('Notes')) {
      return false
    }

    return true
  })

  filterableColumns.forEach((column) => {
    const fieldName = column.fieldName || column.key

    const allValues = _.flatten(
      items.map((item) => {
        const value = get(item, fieldName, '')
        if (typeof value === 'string' && value.includes(';#')) {
          // A lookup holds "id;#name" pairs (several for a multi-lookup); each pair is kept whole so
          // the name can be read below.
          const parts = value.split(';#')
          const pairs: string[] = []
          for (let i = 0; i + 1 < parts.length; i += 2) pairs.push(`${parts[i]};#${parts[i + 1]}`)
          return pairs
        }
        if (typeof value === 'string' && value.includes(';')) {
          return value.split(';')
        }
        return value
      })
    )

    const uniqueValues = _.uniq(allValues).filter((value) => {
      if (value === null || value === undefined || value === '') return false
      if (typeof value === 'string' && value.trim() === '') return false
      return true
    })

    if (uniqueValues.length > 1 && uniqueValues.length < MAX_FILTER_VALUES) {
      const sortedValues = uniqueValues.sort((a, b) => {
        const aStr = String(a)
        const bStr = String(b)
        return aStr.localeCompare(bStr, 'nb-NO')
      })

      const filterItems = sortedValues.map((value) => {
        let displayValue = String(value)

        if (fieldName.includes('OWSUSER') || displayValue.includes('|')) {
          const match = displayValue.match(/\|([^|]+)\|/)
          displayValue = match ? match[1].trim() : displayValue
        }

        if (displayValue.includes(';#')) {
          displayValue = displayValue.split(';#')[1] || displayValue
        }

        return {
          name: displayValue,
          value: String(value),
          selected: false
        }
      })

      filters.push({
        // Forward only `dataType` (e.g. data type `Tags`) to the FilterPanel so
        // taxonomy/Tags fields can render as a hierarchy. We intentionally do
        // NOT forward the full `data` object: `renderAs` is only set for
        // columns that have a match in the column configuration, so forwarding
        // it would label those boolean filters `Ja`/`Nei` while the ones
        // derived from the SharePoint field alone keep their raw value. It also
        // carries `termSetId`, which decides hierarchy rendering.
        column: {
          key: column.key,
          fieldName,
          name: column.name,
          minWidth: column.minWidth,
          dataType: (column as any).dataType
        } as IListColumn,
        items: filterItems
      })
    }
  })

  return filters
}
