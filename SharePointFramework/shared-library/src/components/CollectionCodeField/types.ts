/**
 * What the code field reads of a field in PnP's `PropertyFieldCollectionData`.
 */
export interface ICollectionCodeField {
  id: string
  title: string
  placeholder?: string
}

export interface ICollectionCodeFieldProps {
  /**
   * The field of the collection: its title names the text field.
   */
  field: ICollectionCodeField

  /**
   * The row's value, null or undefined while it has none.
   */
  value: string

  /**
   * Stores the row's value, as PnP hands it to a custom field.
   */
  onUpdate: (fieldId: string, value: string) => void
}
