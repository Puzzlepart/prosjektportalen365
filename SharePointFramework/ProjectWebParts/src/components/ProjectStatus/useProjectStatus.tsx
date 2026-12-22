import { useReducer } from 'react'
import SPDataAdapter from '../../data'
import { IProjectStatusContext } from './context'
import reducer, { initialState } from './reducer'
import { IProjectStatusProps } from './types'
import { useProjectStatusDataFetch } from './useProjectStatusDataFetch'

/**
 * Connects report reducer state and data loading to the shared status context, and tells whether
 * it is unresolved whether the project is shielded, when the page shows only that.
 */
export function useProjectStatus(props: IProjectStatusProps) {
  const [state, dispatch] = useReducer(reducer, initialState)

  useProjectStatusDataFetch(props, state.refetch, state.selectedScope, dispatch)

  const context: IProjectStatusContext = {
    props,
    state,
    dispatch
  }

  // Settled before the web part renders (`BaseProjectWebPart.onInit` configures the adapter).
  const isShieldingUnresolved =
    SPDataAdapter.portalDataService?.shieldedProjectState === 'unresolved'

  return { context, isShieldingUnresolved }
}
