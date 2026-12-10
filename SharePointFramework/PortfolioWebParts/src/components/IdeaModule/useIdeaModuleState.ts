import { useReducer } from 'react'
import reducer, { getInitialState } from './reducer'

/**
 * The idea module's state and its dispatch (`reducer.ts`).
 */
export function useIdeaModuleState() {
  const [state, dispatch] = useReducer(reducer, getInitialState())
  return { state, dispatch } as const
}
