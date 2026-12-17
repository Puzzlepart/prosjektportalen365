import type { IWeb } from '@pnp/sp/webs'
import { useContext, useEffect, useState } from 'react'
import { fetchPhaseAppearances } from '../../data/fetchPhaseAppearances'
import { getPhaseAppearance, IPhaseAppearance, PhaseAppearances } from '../../data/phaseAppearances'
import { PhaseAppearancesContext } from './context'

/**
 * Reads the steps of the installation's phase term sets. Until they are read, and where they
 * cannot be, it gives `undefined`: no step is then known by its name.
 *
 * @param web The hub's web
 */
export function usePhaseAppearances(web: IWeb): PhaseAppearances | undefined {
  const [appearances, setAppearances] = useState<PhaseAppearances>()
  const webUrl = web?.toUrl()

  useEffect(() => {
    if (!web) return
    let isCurrent = true
    fetchPhaseAppearances(web).then(
      (read) => {
        if (isCurrent) setAppearances(read)
      },
      () => {
        // No step is known, as before the term sets were asked for.
      }
    )
    return () => {
      isCurrent = false
    }
  }, [webUrl])

  return appearances
}

/**
 * The step named `name`, from the `PhaseAppearancesProvider` above, or `undefined` for a name no
 * phase term set has.
 *
 * @param name A project's phase text
 */
export function usePhaseAppearance(name: string): IPhaseAppearance | undefined {
  return getPhaseAppearance(useContext(PhaseAppearancesContext), name)
}
