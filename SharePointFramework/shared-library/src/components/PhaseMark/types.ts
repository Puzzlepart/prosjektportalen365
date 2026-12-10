import type { IWeb } from '@pnp/sp/webs'
import { ReactNode } from 'react'
import { IPhaseAppearance } from '../../data/phaseAppearances'

/**
 * Configures the arrow that shows the step a project stands in, where the phase is a text.
 */
export interface IPhaseMarkProps {
  /**
   * The project's phase text: the name of the step it stands in.
   */
  name: string

  /**
   * How the step is drawn. Left out, the step is looked up by its name among the steps of the
   * `PhaseAppearancesProvider` above.
   */
  appearance?: IPhaseAppearance

  /**
   * What the arrow holds: the step's name (`name`, the default), or its short form (`short`): a
   * phase's letter, and a decision point's name where it is short enough, otherwise its letter.
   */
  content?: 'name' | 'short'

  /**
   * `small` (the default) for a table cell, `large` for the project card's badge.
   */
  size?: 'small' | 'large'

  /**
   * What is shown for a name that no phase term set has, and while the term sets are read.
   * Left out, the name is shown as text.
   */
  fallback?: ReactNode
}

/**
 * Configures the provider that reads the installation's phase term sets for the marks below it.
 */
export interface IPhaseAppearancesProviderProps {
  /**
   * The hub's web: its template options name the phase term sets. Without one nothing is read,
   * and the marks show their fallback.
   */
  web: IWeb

  children?: ReactNode
}
