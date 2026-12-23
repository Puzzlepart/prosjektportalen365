import type { IWeb } from '@pnp/sp/presets/all'
import { EditableSPField, ItemFieldValues, SPDataAdapterBase } from 'pp365-shared-library'

/** An idea's row in Prosjektdata as the shared form edits it (D39). */
export interface IProjectDataFormProps {
  /**
   * The panel's heading: the project data of the idea, by its title.
   */
  headerText: string
  /**
   * The fields of the row's content type; the form shows those it may edit.
   */
  fields: EditableSPField[]
  /**
   * The row's values.
   */
  fieldValues: ItemFieldValues
  /**
   * The list's id, which the form needs to save the values of some field types.
   */
  listId: string
  /**
   * The form's data adapter, for its people search and term pickers.
   */
  panelAdapter: SPDataAdapterBase
  /**
   * The hub's web.
   */
  targetWeb?: IWeb
  /**
   * Saves the changed fields.
   */
  onSubmit: (model: { properties: Record<string, any> }) => Promise<void>
  /**
   * Why the last save failed.
   */
  error?: string
  /**
   * Closes the form without saving.
   */
  onClose: () => void
}
