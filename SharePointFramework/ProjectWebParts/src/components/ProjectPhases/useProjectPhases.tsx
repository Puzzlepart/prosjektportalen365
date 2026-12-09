import SPDataAdapter from 'data/SPDataAdapter'
import { ListLogger } from 'pp365-shared-library/lib/logging'
import React, { useEffect, useReducer, useRef } from 'react'
import { ProjectPhases } from '.'
import { IProjectPhasesContext } from './context'
import { isShownAsDecisionPoint } from './decisionPoint'
import reducer, { initialState } from './reducer'
import { IProjectPhasesProps } from './types'
import { useNamesOnly } from './useNamesOnly'
import { useProjectPhasesDataFetch } from './useProjectPhasesDataFetch'
import { Toast, ToastTitle, useId, useToastController } from '@fluentui/react-components'
import resource from 'SharedResources'

/** Connects phase loading, reducer state, logging and phase-change feedback. */
export function useProjectPhases(props: IProjectPhasesProps) {
  const rootRef = useRef(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [state, dispatch] = useReducer(reducer, initialState)

  ListLogger.init(
    SPDataAdapter.portalDataService.web.lists.getByTitle(resource.Lists_Log_Title),
    props.webAbsoluteUrl,
    ProjectPhases.displayName
  )

  useProjectPhasesDataFetch(props, dispatch)

  // What the row holds, for the measuring of it: its steps, which of them are decision points,
  // and the step the project stands in, which is drawn larger.
  const steps = [
    state.isDataLoaded || !!state.error,
    state.phase?.id,
    ...(state.data?.phases ?? [])
      .filter((phase) => phase.isVisible)
      .map((phase) => `${phase.id}:${isShownAsDecisionPoint(props, phase)}`)
  ].join('|')
  const namesOnly = useNamesOnly(listRef, steps)

  const context: IProjectPhasesContext = {
    state,
    props,
    dispatch,
    namesOnly
  }

  const fluentProviderId = useId('fp-project-phases')
  const toasterId = useId('toaster')
  const { dispatchToast } = useToastController(toasterId)

  // Once per error, not on every render while it is set.
  useEffect(() => {
    if (!state.error) return
    dispatchToast(
      <Toast>
        <ToastTitle>{state.error.message}</ToastTitle>
      </Toast>,
      { intent: 'error' }
    )
  }, [state.error])

  return { rootRef, listRef, context, fluentProviderId, toasterId } as const
}
