import { EditableSPField } from '../../models'

/** An item's fields shown as names with their values. */
export interface IPropertyListProps {
  /**
   * The fields to show, each with its value set, in the order they are shown.
   */
  properties: EditableSPField[]

  /**
   * The phase as text (`GtProjectPhaseText`), shown for `GtProjectPhase` in place of the term.
   */
  phaseText?: string

  /**
   * A class for the list, for a layout other than one column.
   */
  className?: string
}
