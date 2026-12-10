import React, { FC } from 'react'
import { PhaseAppearancesContext } from './context'
import { IPhaseAppearancesProviderProps } from './types'
import { usePhaseAppearances } from './usePhaseAppearances'

/**
 * Reads the installation's phase term sets once, and gives the `PhaseMark`s below it what they
 * need to draw a phase text as the phase selector draws the step.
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
