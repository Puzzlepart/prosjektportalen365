import { UnknownAction } from '@reduxjs/toolkit'
import { createContext, Dispatch, useContext } from 'react'
import { IIdeaModuleProps, IIdeaModuleState } from './types'

/** The module's props, its state and the dispatch of its reducer, for descendant components. */
export interface IIdeaModuleContext {
  props: IIdeaModuleProps
  state: IIdeaModuleState
  dispatch: Dispatch<UnknownAction>
}

/** Shared state for the idea module's navigation, fields and commands. */
export const IdeaModuleContext = createContext<IIdeaModuleContext>(null)

/**
 * Hook to get the `IdeaModuleContext`
 */
export function useIdeaModuleContext() {
  return useContext(IdeaModuleContext)
}
