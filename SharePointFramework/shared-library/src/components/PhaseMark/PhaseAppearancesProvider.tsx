import React, { FC } from 'react'
import { PhaseAppearancesContext } from './context'
import { IPhaseAppearancesProviderProps } from './types'
import { usePhaseAppearances } from './usePhaseAppearances'

/**
 * Reads the installation's phase term sets once, and gives the components below it the steps by
 * their names (`usePhaseAppearance`): a phase's letter, and whether a step is a decision point.
 */
export const PhaseAppearancesProvider: FC<IPhaseAppearancesProviderProps> = (props) => {
  const appearances = usePhaseAppearances(props.web)
  return (
    <PhaseAppearancesContext.Provider value={appearances}>
      {props.children}
    </PhaseAppearancesContext.Provider>
  )
}

PhaseAppearancesProvider.displayName = 'PhaseAppearancesProvider'
