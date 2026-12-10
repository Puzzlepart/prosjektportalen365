import SPDataAdapter from 'data/SPDataAdapter'
import { ListLogger } from 'pp365-shared-library/lib/logging'
import React, { useEffect, useReducer, useRef } from 'react'
import { ProjectPhases } from '.'
import { IProjectPhasesContext } from './context'
import reducer, { initialState } from './reducer'
import { IProjectPhasesProps } from './types'
import { useProjectPhasesDataFetch } from './useProjectPhasesDataFetch'
import { Toast, ToastTitle, useId, useToastController } from '@fluentui/react-components'
import resource from 'SharedResources'

/** Connects phase loading, reducer state, logging and phase-change feedback. */
export function useProjectPhases(props: IProjectPhasesProps) {
  const rootRef = useRef(null)
  const [state, dispatch] = useReducer(reducer, initialState)

  ListLogger.init(
    SPDataAdapter.portalDataService.web.lists.getByTitle(resource.Lists_Log_Title),
    props.webAbsoluteUrl,
    ProjectPhases.displayName
  )

  useProjectPhasesDataFetch(props, dispatch)

  const context: IProjectPhasesContext = {
    state,
    props,
    dispatch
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

  // Settled before the web part renders (`BaseProjectWebPart.onInit` configures the adapter). The
  // data fetch gives no permission to change the phase then.
  const isShieldingUnresolved =
    SPDataAdapter.portalDataService?.shieldedProjectState === 'unresolved'

  return { rootRef, context, fluentProviderId, toasterId, isShieldingUnresolved } as const
}
