import { SPDataAdapterBase } from 'pp365-shared-library'
import { useMemo } from 'react'
import { useIdeaModuleContext } from './context'

/**
 * The data adapter of the shared form (`CustomEditPanel`): the hub's client and the page's
 * context are all the form needs of one (its people search and term pickers).
 */
export function usePanelAdapter() {
  const { props } = useIdeaModuleContext()
  return useMemo(
    () => Object.assign(new SPDataAdapterBase(), { sp: props.sp, spfxContext: props.spfxContext }),
    [props.sp, props.spfxContext]
  )
}
