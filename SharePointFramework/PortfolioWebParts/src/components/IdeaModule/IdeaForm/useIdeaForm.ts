import * as strings from 'PortfolioWebPartsStrings'
import { format, ItemFieldValues, SPDataAdapterBase } from 'pp365-shared-library'
import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import { useMemo, useState } from 'react'
import { useIdeaModuleContext } from '../context'
import { getFormFieldNames, getIdeaPhase } from '../ideaFlow'
import { CLOSE_FORM, CLOSE_RECEIPT, IDEA_SAVED, OPEN_FORM, SHOW_RECEIPT } from '../reducer'

/** Marks the start page's «Registrer ny idé», where the focus goes when the form closes. */
export const REGISTER_FOCUS_TARGET = 'data-idea-register'

/** Marks the idea page's «Rediger», where the focus goes when the form closes. */
export const EDIT_FOCUS_TARGET = 'data-idea-edit'

/** Marks the idea page's title, where the focus goes after «Se idéen». */
export const TITLE_FOCUS_TARGET = 'data-idea-title'

/**
 * Gives the focus to the element marked with an attribute, once the page has drawn it: a panel
 * that closes gives the focus back only after keyboard use (Fluent's restorer), and the element
 * that opened it may have been drawn anew (WCAG 2.4.3).
 *
 * @param attribute The attribute that marks the element
 */
function focusMarked(attribute: string) {
  requestAnimationFrame(() => document.querySelector<HTMLElement>(`[${attribute}]`)?.focus())
}

/**
 * Component logic hook for `IdeaForm`: the shared `CustomEditPanel` with the idea's fields, the
 * registration's and for a processor in processing the processing's too (D37); a new idea is
 * added with the user as its reporter when the form names none, read again, and shown in the
 * receipt (D38); an edited idea is saved, read again and told in a toast. Nothing reloads the
 * page, and a save that fails is told in the panel.
 */
export function useIdeaForm() {
  const context = useIdeaModuleContext()
  const { state, dispatch, process, list, props, permissions, userId, itemActions } = context
  const telemetry = useTelemetry()
  const [error, setError] = useState<string>()

  const ideaId = state.form?.ideaId
  const isNew = !!state.form && !ideaId
  const idea = ideaId ? list?.listItems.find((item) => item.Id === ideaId) : undefined
  const phase = idea && process ? getIdeaPhase(idea, process) : undefined

  // The form's data adapter: the hub's client and the page's context are all the shared form
  // needs of one (its people search and term pickers).
  const panelAdapter = useMemo(
    () => Object.assign(new SPDataAdapterBase(), { sp: props.sp, spfxContext: props.spfxContext }),
    [props.sp, props.spfxContext]
  )

  const fields = useMemo(
    () =>
      getFormFieldNames(phase, permissions.isProcessor)
        .map((name) => list?.fields?.find((field) => field.internalName === name))
        .filter(Boolean),
    [list, phase, permissions.isProcessor]
  )

  const fieldValues = useMemo(() => new ItemFieldValues(idea ?? {}), [idea])

  /**
   * The idea as the list read gives it, read again after a save; what was saved, if it cannot be
   * read, so the module still shows it.
   *
   * @param id The idea's id
   * @param fallback What the module knows of the idea
   */
  const readBack = async (id: number, fallback: Record<string, any>) => {
    try {
      return await props.dataAdapter.getIdea(process, id, list.listColumns)
    } catch (readError) {
      telemetry.trackError(readError)
      return { ...fallback, Id: id }
    }
  }

  /**
   * Saves the form: adds a new idea and shows its receipt, or updates the idea and closes.
   *
   * @param model The form's model, whose `properties` are the changed fields
   */
  const onSubmit = async ({ properties }: { properties: Record<string, any> }) => {
    setError(undefined)
    try {
      if (isNew) {
        const reporter = userId ? { GtIdeaReporterId: userId } : {}
        const id = await itemActions.addItem({ ...reporter, ...properties })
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
        dispatch(CLOSE_RECEIPT())
        context.navigate({ processId: process.id, view: 'mine', ideaId: state.receipt.ideaId })
        focusMarked(TITLE_FOCUS_TARGET)
      },
      registerAnother: () => dispatch(OPEN_FORM({}))
    },
    closeReceipt
  } as const
}
