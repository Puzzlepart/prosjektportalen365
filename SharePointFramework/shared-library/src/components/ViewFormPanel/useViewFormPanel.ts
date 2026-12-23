import { useId } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import { useEffect, useState } from 'react'
import { useTelemetry } from '../../telemetry'
import { IViewFormPanelProps, IViewFormValues } from './types'

/**
 * Component logic hook for `ViewFormPanel`: the view the form edits, whether it may be saved, and
 * the save through the list, whose refusal the panel tells and counts once by its error code.
 *
 * @param props The panel's props
 */
export function useViewFormPanel(props: IViewFormPanelProps) {
  const [view, setValues] = useState<IViewFormValues>(props.values)
  // A save writes to the views list in the hub, where SharePoint enforces the permission. A user
  // the menu let in but the list refuses must be told, not left with a form that did nothing.
  const [saveError, setSaveError] = useState<string>()
  const telemetry = useTelemetry()
  const defaultViewWarningId = useId('default-view-warning')

  // The panel stays mounted while it is closed: it takes the view's values, and forgets a refusal
  // it told of, whenever it opens, closes or is given another view.
  useEffect(() => {
    setValues(props.values)
    setSaveError(undefined)
  }, [props.open, props.values])

  /**
   * Sets a value of the view.
   */
  const setView = <K extends keyof IViewFormValues>(key: K, value: IViewFormValues[K]) => {
    setValues((previous) => ({ ...previous, [key]: value }))
  }

  /**
   * A title of at least two characters and a search query of at least 51. A view saved without a
   * search query has none, and the form failed as it opened to edit it.
   */
  const isSaveDisabled = (view.title ?? '').length < 2 || (view.searchQuery ?? '').length < 51

  /**
   * Saves the view through the list; a refusal stays in the panel and is counted.
   */
  const onSave = async () => {
    setSaveError(undefined)
    try {
      await props.list.save(view, props.isEditing)
    } catch (error) {
      telemetry.trackError(error)
      setSaveError(strings.ViewFormSaveErrorText)
    }
  }

  return {
    view,
    setView,
    onSave: isSaveDisabled ? undefined : onSave,
    saveError,
    defaultViewWarningId
  } as const
}
