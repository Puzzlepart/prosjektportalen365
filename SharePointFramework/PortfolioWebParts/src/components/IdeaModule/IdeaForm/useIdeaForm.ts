import * as strings from 'PortfolioWebPartsStrings'
import { format, ItemFieldValues } from 'pp365-shared-library'
import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import { useMemo, useState } from 'react'
import { useIdeaModuleContext } from '../context'
import {
  EDIT_FOCUS_TARGET,
  focusMarked,
  REGISTER_FOCUS_TARGET,
  TITLE_FOCUS_TARGET
} from '../focusTargets'
import { getFormFieldNames, getIdeaPhase } from '../ideaFlow'
import { CLOSE_FORM, CLOSE_RECEIPT, IDEA_SAVED, OPEN_FORM, SHOW_RECEIPT } from '../reducer'
import { useIdeaReadBack } from '../useIdeaReadBack'
import { usePanelAdapter } from '../usePanelAdapter'

/**
 * Component logic hook for `IdeaForm`: the shared `CustomEditPanel` with the idea's fields, the
 * registration's and for a processor in processing the processing's too (D37); a new idea's form
 * opens with the user as its reporter (D88), and the idea is added, read again, and shown in the
 * receipt (D38), and the registration is counted for usage statistics; an edited idea is saved,
 * read again and told in a toast. Nothing reloads the page, and a save that fails is told in the
 * panel.
 */
export function useIdeaForm() {
  const context = useIdeaModuleContext()
  const { state, dispatch, process, list, props, permissions, userId, itemActions } = context
  const telemetry = useTelemetry()
  const readBack = useIdeaReadBack()
  const [error, setError] = useState<string>()

  const ideaId = state.form?.ideaId
  const isNew = !!state.form && !ideaId
  const idea = ideaId ? list?.listItems.find((item) => item.Id === ideaId) : undefined
  const phase = idea && process ? getIdeaPhase(idea, process) : undefined

  const panelAdapter = usePanelAdapter()

  const fields = useMemo(
    () =>
      getFormFieldNames(phase, permissions.isProcessor)
        .map((name) => list?.fields?.find((field) => field.internalName === name))
        .filter(Boolean),
    [list, phase, permissions.isProcessor]
  )

  /** The idea's values, or a new idea's: the user as its reporter, who may pick another (D88). */
  const user = props.pageContext?.user
  const fieldValues = useMemo(() => {
    if (idea || !userId) return new ItemFieldValues(idea ?? {})
    const reporter = { Id: userId, Title: user?.displayName, EMail: user?.email }
    return new ItemFieldValues({ GtIdeaReporter: reporter })
  }, [idea, userId, user?.displayName, user?.email])

  /**
   * Saves the form: adds a new idea and shows its receipt, or updates the idea and closes.
   *
   * @param model The form's model, whose `properties` are the changed fields
   */
  const onSubmit = async ({ properties }: { properties: Record<string, any> }) => {
    setError(undefined)
    try {
      if (isNew) {
        // The form gives only what was changed in it, not the reporter it opened with.
        const reporter = userId ? { GtIdeaReporterId: userId } : {}
        const id = await itemActions.addItem({ ...reporter, ...properties })
        telemetry.track('idea.registered')
        const item = await readBack(id, { Title: properties.Title, AuthorId: userId })
        dispatch(IDEA_SAVED({ processId: process.id, item }))
        dispatch(SHOW_RECEIPT({ ideaId: id }))
      } else {
        await itemActions.updateItem(idea.Id, properties)
        const item = await readBack(idea.Id, { ...idea, ...properties })
        dispatch(IDEA_SAVED({ processId: process.id, item }))
        dispatch(CLOSE_FORM())
        context.notify('success', strings.Idea.IdeaSavedTitle)
        focusMarked(EDIT_FOCUS_TARGET)
      }
    } catch {
      // The shared item hook counted the failure once, by its code.
      setError(isNew ? strings.Idea.RegisterFailedText : strings.Idea.SaveFailedText)
    }
  }

  // With several processes the form says which one the new idea goes to (D93).
  let title = strings.Idea.EditIdeaTitle
  if (isNew) {
    title =
      context.pickableProcesses.length > 1
        ? format(strings.Idea.NewIdeaInProcessTitle, process.title)
        : strings.Idea.NewIdeaTitle
  }

  const closeForm = () => {
    setError(undefined)
    dispatch(CLOSE_FORM())
    focusMarked(isNew ? REGISTER_FOCUS_TARGET : EDIT_FOCUS_TARGET)
  }

  const receiptIdea = state.receipt
    ? list?.listItems.find((item) => item.Id === state.receipt.ideaId)
    : undefined

  const closeReceipt = () => {
    dispatch(CLOSE_RECEIPT())
    focusMarked(REGISTER_FOCUS_TARGET)
  }

  return {
    isOpen: !!state.form,
    isNew,
    title,
    fields,
    fieldValues,
    panelAdapter,
    targetWeb: props.sp?.web,
    listId: list?.listId,
    onSubmit,
    error,
    closeForm,
    receipt: state.receipt && {
      text: format(strings.Idea.ReceiptText, receiptIdea?.Title ?? ''),
      showIdea: () => {
        const { ideaId: newId } = state.receipt
        // Registered from an overview that has it, the idea opens there, so «Tilbake» finds the
        // overview as it was (D97, D101); else among the user's own.
        const isInView = context.view?.ideas.some((item) => item.Id === newId)
        dispatch(CLOSE_RECEIPT())
        context.navigate({
          processId: process.id,
          view: isInView ? context.view.view.key : 'mine',
          ideaId: newId
        })
        focusMarked(TITLE_FOCUS_TARGET)
      },
      registerAnother: () => dispatch(OPEN_FORM({}))
    },
    closeReceipt
  } as const
}
