import { createContext } from 'react'
import { PhaseAppearances } from '../../data/phaseAppearances'

/**
 * The steps of the installation's phase term sets, by name, for the `PhaseMark`s below.
 * `undefined` while they are read, and where they could not be read.
 */
export const PhaseAppearancesContext = createContext<PhaseAppearances>(undefined)
