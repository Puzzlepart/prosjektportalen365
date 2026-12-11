import type { IWeb } from '@pnp/sp/webs'
import { ReactNode } from 'react'
import { IPhaseAppearance } from '../../data/phaseAppearances'

/**
 * Configures the badge that shows the step a project stands in, where the phase is a text.
 */
export interface IPhaseMarkProps {
  /**
   * The project's phase text: the name of the step it stands in.
   */
  name: string

  /**
   * The step as the installation's phase term sets have it, from `usePhaseAppearance`.
   */
  appearance: IPhaseAppearance
}

/**
 * Configures the provider that reads the installation's phase term sets for the components
 * below it.
 */
export interface IPhaseAppearancesProviderProps {
  /**
   * The hub's web: its template options name the phase term sets. Without one nothing is read,
   * and no step is known.
   */
  web: IWeb

  children?: ReactNode
}
