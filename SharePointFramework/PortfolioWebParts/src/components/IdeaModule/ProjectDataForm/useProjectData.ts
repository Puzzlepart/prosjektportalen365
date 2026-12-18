import type { IProjectDataForm } from 'data/ideaData'
import * as strings from 'PortfolioWebPartsStrings'
import { format, ItemFieldValues } from 'pp365-shared-library'
import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import { useState } from 'react'
import { useIdeaModuleContext } from '../context'
import { focusMarked, PROJECT_DATA_FOCUS_TARGET } from '../focusTargets'
import { canCreateProjectData, hasProjectData } from '../ideaFlow'
import { IDEA_SAVED, PROJECT_DATA_CREATED, PROJECT_DATA_LINKED } from '../reducer'
import { useIdeaReadBack } from '../useIdeaReadBack'
import { usePanelAdapter } from '../usePanelAdapter'
import { IProjectDataFormProps } from './types'

/** The project data form once its row is read: the row's id and values beside the list's fields. */
interface IOpenProjectDataForm extends IProjectDataForm {
  id: number
  fieldValues: ItemFieldValues
}

/**
 * Logic hook for an idea's project data on its page (D39): «Opprett prosjektdata» for a processor
 * once the idea is approved, which adds the idea's row in Prosjektdata, links it and opens it in the
 * shared form, and «Rediger prosjektdata» after. A row made but not linked is linked on the next
 * try, not made again, as the old command did. The creation is counted for usage statistics once
 * the row is linked. The form's open state is kept here, beside the list's fields, which are no
 * state for the module's reducer.
 */
export function useProjectData() {
  const context = useIdeaModuleContext()
  const { idea, process, props, state, dispatch, itemActions, projectDataActions, notify } = context
  const telemetry = useTelemetry()
  const readBack = useIdeaReadBack()
  const panelAdapter = usePanelAdapter()
  const [busy, setBusy] = useState<'creating' | 'opening'>()
  const [form, setForm] = useState<IOpenProjectDataForm>()
  const [error, setError] = useState<string>()
  const item = idea?.item
  const isProcessor = context.permissions.isProcessor

  /**
   * Reads the row and opens it in the form. A read that fails is told in a toast, and counted.
   *
   * @param projectDataId The row's id
   */
  const openForm = async (projectDataId: number) => {
    setBusy('opening')
    try {
      const loaded = await props.dataAdapter.getProjectDataForm(projectDataId)
      setError(undefined)
      setForm({ ...loaded, id: projectDataId, fieldValues: new ItemFieldValues(loaded.item) })
    } catch (loadError) {
      telemetry.trackError(loadError)
      notify('error', strings.Idea.ProjectDataLoadFailedText)
    } finally {
      setBusy(undefined)
    }
  }

  /**
   * Adds the idea's row in Prosjektdata, named after the idea as the old command named it, or takes
   * the row an earlier try made; links it to the idea, and opens it in the form.
   */
  const createProjectData = async () => {
    setBusy('creating')
    let projectDataId = state.unlinkedProjectData?.[item.Id]
    try {
      if (!projectDataId) {
        projectDataId = await projectDataActions.addItem({
          Title: item.Title,
          GtProjectFinanceName: item.Title
        })
        dispatch(PROJECT_DATA_CREATED({ ideaId: item.Id, projectDataId }))
      }
      await itemActions.updateItem(item.Id, { GtIdeaProjectDataId: projectDataId })
    } catch {
      // The shared item hook counted the failure once, by its code.
      notify(
        'error',
        strings.Idea.ProjectDataCreateFailedTitle,
        strings.Idea.ProjectDataCreateFailedText
      )
      setBusy(undefined)
      return
    }
    dispatch(PROJECT_DATA_LINKED({ ideaId: item.Id }))
    telemetry.track('idea.projectDataCreated')
    const saved = await readBack(item.Id, { ...item, GtIdeaProjectDataId: projectDataId })
    dispatch(IDEA_SAVED({ processId: process.id, item: saved }))
    await openForm(projectDataId)
  }

  /**
   * Saves the form's changed fields, closes it and tells it in a toast.
   *
   * @param model The form's model, whose `properties` are the changed fields
   */
  const onSubmit = async ({ properties }: { properties: Record<string, any> }) => {
    setError(undefined)
    try {
      await projectDataActions.updateItem(form.id, properties)
    } catch {
      // The shared item hook counted the failure once, by its code.
      setError(strings.Idea.ProjectDataSaveFailedText)
      return
    }
    setForm(undefined)
    notify('success', strings.Idea.ProjectDataSavedTitle)
    focusMarked(PROJECT_DATA_FOCUS_TARGET)
  }

  const closeForm = () => {
    setForm(undefined)
    setError(undefined)
    focusMarked(PROJECT_DATA_FOCUS_TARGET)
  }

  const formProps: IProjectDataFormProps | undefined = form && {
    headerText: format(strings.Idea.ProjectDataFormTitle, item?.Title ?? ''),
    fields: form.fields,
    fieldValues: form.fieldValues,
    listId: form.listId,
    panelAdapter,
    targetWeb: props.sp?.web,
    onSubmit,
    error,
    onClose: closeForm
  }

  return {
    canCreate: !!item && canCreateProjectData(item, idea.phase, isProcessor),
    canEdit: !!item && isProcessor && hasProjectData(item),
    busy,
    create: () => {
      void createProjectData()
    },
    edit: () => {
      void openForm(item.GtIdeaProjectDataId)
    },
    form: formProps
  } as const
}
