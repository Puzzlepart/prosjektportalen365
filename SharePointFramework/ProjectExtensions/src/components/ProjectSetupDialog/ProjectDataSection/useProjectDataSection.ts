import { useAnnounce, useRestoreFocusTarget } from '@fluentui/react-components'
import { SPDataAdapter } from 'data'
import { format, ICustomEditPanelProps, ItemFieldValues } from 'pp365-shared-library'
import * as strings from 'ProjectExtensionsStrings'
import { useMemo, useRef, useState } from 'react'
import { useProjectSetupDialogContext } from '../context'
import { PROJECT_DATA_SAVED } from '../reducer'
import { PROJECT_DATA_HIDDEN_FIELDS, shownProjectDataFields } from './projectDataFields'

/**
 * Logic hook for the «Prosjektdata» tab: the row's filled-in fields for the read view, and for a
 * user who may edit the row, the shared form. A save goes to the hub's row, and the saved row to
 * the dialog's state, so the setup fills the project information from the edited values. Names
 * the values the setup leaves out with the template chosen.
 */
export function useProjectDataSection() {
  const { dispatch, projectData: view, unusedProjectData: unused } = useProjectSetupDialogContext()
  const { announce } = useAnnounce()
  // Typed here: the hook's own type is Tabster's, which this module cannot name.
  const restoreFocusTarget: { 'data-tabster'?: string } = useRestoreFocusTarget()
  const editButtonRef = useRef<HTMLButtonElement>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [saveError, setSaveError] = useState<string>()
  const data = view?.data

  const properties = useMemo(() => shownProjectDataFields(data?.fields ?? []), [data])
  const phaseText = data?.fieldValues.get<string>('GtProjectPhaseText', {
    format: 'text',
    defaultValue: ''
  })

  /**
   * Saves the form's changed fields to the hub's row, hands the saved row to the setup, reads the
   * row again for the read view and closes the form.
   *
   * @param model The form's model, whose `properties` are the changed fields
   */
  const onSubmit = async ({ properties: changed }: { properties: Record<string, any> }) => {
    setSaveError(undefined)
    let saved: ItemFieldValues
    try {
      saved = await SPDataAdapter.updateProjectData(data.id, changed)
    } catch {
      setSaveError(strings.ProjectDataSaveFailedText)
      return
    }
    // A row that cannot be read back leaves the setup the values it had.
    if (saved) dispatch(PROJECT_DATA_SAVED(saved))
    await view.reload()
    closeForm()
    announce(strings.ProjectDataSavedText, { polite: true })
  }

  /**
   * Closes the form and gives the focus back to the button that opened it, once the page has
   * drawn it: Fluent's restorer does so only after keyboard use, and a save leaves the focus on
   * a button that is gone (WCAG 2.4.3).
   */
  function closeForm() {
    setIsEditing(false)
    setSaveError(undefined)
    requestAnimationFrame(() => editButtonRef.current?.focus())
  }

  const form: ICustomEditPanelProps | undefined =
    isEditing && data
      ? {
          open: true,
          headerText: strings.ProjectDataEditButtonText,
          fields: data.fields,
          fieldValues: data.fieldValues,
          dataAdapter: SPDataAdapter,
          hiddenFields: PROJECT_DATA_HIDDEN_FIELDS,
          targetWeb: SPDataAdapter.portalDataService.web,
          targetListId: data.listId,
          onClose: closeForm,
          submit: {
            onSubmit,
            saveProgressText: strings.ProjectDataSaveProgressText,
            error: saveError
          }
        }
      : undefined

  return {
    isLoading: !data && !view?.loadFailed,
    loadFailed: !!view?.loadFailed,
    properties,
    phaseText,
    unusedText:
      unused?.fieldNames.length > 0
        ? format(
            strings.ProjectDataUnusedFieldsText,
            unused.templateName,
            unused.fieldNames.join(', ')
          )
        : undefined,
    canEdit: !!data?.canEdit,
    edit: () => setIsEditing(true),
    editButton: { ...restoreFocusTarget, ref: editButtonRef },
    form
  } as const
}
