import strings from 'ProjectExtensionsStrings'
import { IListColumn } from 'pp365-shared-library'

/** The field of the column that tells whether the selected template sets an item. */
export const IN_TEMPLATE_FIELD = 'inTemplate'

/**
 * What the column «Angitt i mal» says: «Ja» for an item the selected template sets in its
 * Maloppsett row (its list content or extensions), else «Nei».
 *
 * @param inTemplate Whether the template sets the item
 */
export function inTemplateText(inTemplate: boolean): string {
  return inTemplate ? strings.YesLabel : strings.NoLabel
}

/**
 * The column «Angitt i mal», after the description: whether the selected template sets the item
 * in its Maloppsett row, which the list sorts and groups by (D80).
 *
 * @param templateKeys The keys of the items the template sets
 */
export function inTemplateColumn<T extends { key: string | number }>(
  templateKeys: Set<string>
): IListColumn<T> {
  return {
    key: IN_TEMPLATE_FIELD,
    fieldName: IN_TEMPLATE_FIELD,
    name: strings.SetInTemplateLabel,
    minWidth: 110,
    maxWidth: 130,
    data: { type: 'Text', isGroupable: true },
    onRender: (item: T) => inTemplateText(templateKeys.has(String(item.key)))
  }
}
