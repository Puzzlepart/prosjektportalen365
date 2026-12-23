import { HTMLAttributes } from 'react'
import { EditableSPField } from '../../../models'

/** One field in read mode: its name and its value. */
export interface IPropertyListItemProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * The field, with its value set.
   */
  model: EditableSPField

  /**
   * The phase as text (`GtProjectPhaseText`), shown for `GtProjectPhase` in place of the term.
   */
  phaseText?: string
}
