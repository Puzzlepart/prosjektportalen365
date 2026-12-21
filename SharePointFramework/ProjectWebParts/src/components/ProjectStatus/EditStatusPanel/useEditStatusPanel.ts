import type { IWeb } from '@pnp/sp/webs'
import { ItemFieldValues, PortalDataService } from 'pp365-shared-library'
import SPDataAdapter from '../../../data'
import { useProjectStatusContext } from '../context'
import { CLOSE_PANEL } from '../reducer'
import { useEditStatusPanelSubmit } from './useEditStatusPanelSubmit'
import strings from 'ProjectWebPartsStrings'

/**
 * The web that holds the report list: the project site for a shielded project, otherwise the hub.
 * The panel looks up people and terms there, so a person gets the ID that web has for them; looked
 * up on the hub, a shielded project's report would lose its people and terms, or get another
 * person.
 * Nothing while it is unresolved whether the project is shielded, when the panel cannot be opened.
 *
 * @param portalDataService The data adapter's portal data service
 */
export function getReportWeb(
  portalDataService?: Pick<PortalDataService, 'shieldedProjectState' | 'getProjectDataWeb'>
): IWeb | undefined {
  if (!portalDataService || portalDataService.shieldedProjectState === 'unresolved') {
    return undefined
  }
  return portalDataService.getProjectDataWeb()
}

/** Prepares report fields, initial values and submission state for the status editor. */
export function useEditStatusPanel() {
  const context = useProjectStatusContext()
  const { selectedReport, activePanel } = context.state
  const isOpen = activePanel?.name === 'EditStatusPanel'
  const onDismiss = () => context.dispatch(CLOSE_PANEL())
  const fieldValues = selectedReport?.fieldValues ?? new ItemFieldValues()
  const fields = (context.state.data?.reportFields ?? []).map((field) =>
    field.setValue(fieldValues)
  )
  const submit = useEditStatusPanelSubmit()

  return {
    headerText: activePanel?.headerText ?? strings.EditStatusPanelText,
    isOpen,
    onDismiss,
    fieldValues,
    fields,
    submit,
    reportListId: context.state.data?.reportListId,
    targetWeb: getReportWeb(SPDataAdapter.portalDataService)
  }
}
