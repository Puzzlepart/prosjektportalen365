import type { IIdeaListCheck } from 'data/ideaData'
import * as strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import { MouseEvent, useEffect, useState } from 'react'
import { useIdeaModuleContext } from '../context'
import { focusMarked, SETTINGS_FOCUS_TARGET } from '../focusTargets'
import { getLocationHash, isPlainClick } from '../ideaLocation'
import {
  IIdeaProcessSettings,
  ISettingsChoice,
  newProcessItem,
  savedProcess,
  settingsOf,
  toConfigurationItem
} from '../ideaProcessSettings'
import { DATA_RELOAD, PROCESS_SAVED } from '../reducer'

/** The two steps whose choices the settings edit. */
type SettingsStep = 'registration' | 'processing'

/** A line of the list's check: whether it is right, and what it says. */
export interface IListCheckLine {
  ok: boolean
  text: string
}

/** The legends of the three fixed choices; a customer's own choice is shown by its key. */
const CHOICE_LEGENDS: Record<string, string> = {
  approve: strings.Idea.ChoiceApproveLegend,
  consideration: strings.Idea.ChoiceConsiderationLegend,
  reject: strings.Idea.ChoiceRejectLegend
}

/**
 * What the check of a process's list says (D42), a line per problem, or that the list is right.
 *
 * @param check The check, or none while it runs
 * @param listTitle The title of the list that was checked
 * @param failed Whether the check itself failed
 */
export function getListCheckLines(
  check: IIdeaListCheck | undefined,
  listTitle: string,
  failed = false
): IListCheckLine[] {
  if (failed) return [{ ok: false, text: strings.Idea.ListCheckFailedText }]
  if (!check) return []
  if (!check.exists)
    return [{ ok: false, text: format(strings.Idea.ListCheckMissingText, listTitle) }]
  const lines: IListCheckLine[] = []
  if (check.hasContentType === false) {
    lines.push({ ok: false, text: strings.Idea.ListCheckContentTypeText })
  }
  if (check.missingFields?.length) {
    lines.push({
      ok: false,
      text: format(strings.Idea.ListCheckFieldsText, check.missingFields.join(', '))
    })
  }
  if (check.editsOwnOnly === false)
    lines.push({ ok: false, text: strings.Idea.ListCheckEditOwnText })
  if (check.hasProcessorsLevel === false) {
    lines.push({ ok: false, text: strings.Idea.ListCheckProcessorsText })
  }
  const isPartly = [check.hasContentType, check.missingFields, check.hasProcessorsLevel].some(
    (part) => part === undefined
  )
  if (isPartly) lines.push({ ok: false, text: strings.Idea.ListCheckUnknownText })
  return lines.length > 0 ? lines : [{ ok: true, text: strings.Idea.ListCheckOkText }]
}

/**
 * Component logic hook for `IdeaSettings` (R1, D16, D43): a process's name and list, the start
 * page's heading and sentence, the dialogs' texts and the two steps' choices, each choice's value
 * picked among the list field's own choices; the check of the list (D42), run when the settings
 * open and again on request, of the list title written; a new process, made from this one; and
 * links to the other processes' settings.
 * Saving keeps the process in the module, and reads the processes again when its list changes;
 * adding one reads them again and opens the new process's settings. A save that fails is told in
 * the settings, and counted.
 */
export function useIdeaSettings() {
  const { process, list, props, state, dispatch, notify, navigate, hrefFor } =
    useIdeaModuleContext()
  const telemetry = useTelemetry()
  const [settings, setSettings] = useState<IIdeaProcessSettings>(() => settingsOf(process))
  const [check, setCheck] = useState<{
    result?: IIdeaListCheck
    listTitle: string
    failed?: boolean
  }>()
  const [isChecking, setChecking] = useState(false)
  const [isSaving, setSaving] = useState(false)
  const [error, setError] = useState<string>()
  const [newProcess, setNewProcess] = useState<{
    title: string
    listTitle: string
    isSaving?: boolean
    error?: string
  }>()

  /**
   * Checks a list as a list made by hand must be (D42).
   *
   * @param listTitle The list's title
   */
  const runCheck = async (listTitle: string) => {
    setChecking(true)
    try {
      setCheck({ result: await props.dataAdapter.checkIdeaList(listTitle), listTitle })
    } catch (checkError) {
      telemetry.trackError(checkError)
      setCheck({ listTitle, failed: true })
    } finally {
      setChecking(false)
    }
  }

  // As the settings open, the focus goes to their heading, from the link or button that opened
  // them, which is gone (WCAG 2.4.3), and the list the process has is checked. The view is drawn
  // anew for each process.
  useEffect(() => {
    focusMarked(SETTINGS_FOCUS_TARGET, 'heading')
    void runCheck(process.listTitle)
  }, [])

  const update = (changes: Partial<IIdeaProcessSettings>) =>
    setSettings((previous) => ({ ...previous, ...changes }))

  /**
   * Changes one of a step's choices.
   *
   * @param step The step
   * @param key The choice's key
   * @param changes What changes
   */
  const updateChoice = (step: SettingsStep, key: string, changes: Partial<ISettingsChoice>) =>
    setSettings((previous) => ({
      ...previous,
      [step]: previous[step].map((choice) =>
        choice.key === key ? { ...choice, ...changes } : choice
      )
    }))

  /**
   * The values a step's choice may write: the list field's own choices, and the one it writes now
   * if the field has it no more.
   *
   * @param fieldName The step's field
   * @param current The value the choice writes now
   */
  const valuesOf = (fieldName: string, current: string): string[] => {
    const choices = list?.fields?.find((field) => field.internalName === fieldName)?.choices ?? []
    return current && !choices.includes(current) ? [current, ...choices] : choices
  }

  const nameError = settings.title.trim() ? undefined : strings.Idea.ProcessNameRequiredText
  const listError = settings.listTitle.trim() ? undefined : strings.Idea.ProcessListRequiredText

  /**
   * Saves the settings to the process's row, and keeps the process in the module; another list is
   * read with the processes again.
   */
  const saveSettings = async () => {
    setSaving(true)
    setError(undefined)
    const item = toConfigurationItem(process, settings)
    try {
      await props.dataAdapter.saveIdeaProcess(props.ideaConfigurationList, process.id, item)
    } catch (saveError) {
      telemetry.trackError(saveError)
      setError(strings.Idea.SettingsSaveFailedText)
      setSaving(false)
      return
    }
    setSaving(false)
    notify('success', strings.Idea.SettingsSavedTitle)
    if (item.GtIdeaRegistrationList === process.listTitle) {
      dispatch(PROCESS_SAVED(savedProcess(process, item)))
    } else {
      dispatch(DATA_RELOAD())
    }
  }

  /**
   * Adds a process made from this one, reads the processes again and opens its settings.
   */
  const addProcess = async () => {
    const { title, listTitle } = newProcess
    setNewProcess({ title, listTitle, isSaving: true })
    let id: number
    try {
      id = await props.dataAdapter.addIdeaProcess(
        props.ideaConfigurationList,
        newProcessItem(process, title.trim(), listTitle.trim())
      )
    } catch (addError) {
      telemetry.trackError(addError)
      setNewProcess({ title, listTitle, error: strings.Idea.ProcessAddFailedText })
      return
    }
    setNewProcess(undefined)
    notify('success', strings.Idea.ProcessAddedTitle)
    // With two processes or more, the address names the process.
    window.location.hash = getLocationHash({ processId: id, view: 'settings' }, true)
    dispatch(DATA_RELOAD())
  }

  // The other processes' settings: a process whose list cannot be read shows nowhere else, as one
  // added before its list is made (D43). A process not moved yet has none.
  const otherProcesses = state.processes
    .filter((other) => other.isMoved && other.id !== process.id)
    .map((other) => {
      const target = { processId: other.id, view: 'settings' as const }
      return {
        id: other.id,
        text: state.processData[other.id]?.failed
          ? format(strings.Idea.ProcessUnreadableLink, other.title)
          : other.title,
        href: hrefFor(target),
        onClick: (event: MouseEvent<HTMLElement>) => {
          if (!isPlainClick(event)) return
          event.preventDefault()
          navigate(target)
        }
      }
    })

  const choicesOf = (step: SettingsStep, fieldName: string) =>
    settings[step].map((choice) => ({
      ...choice,
      legend: CHOICE_LEGENDS[choice.key] ?? choice.key,
      values: valuesOf(fieldName, choice.recommendation)
    }))

  return {
    title: format(strings.Idea.SettingsTitle, process.title),
    otherProcesses,
    settings,
    update,
    nameError,
    listError,
    recommendation: {
      text: settings.registrationText,
      setText: (registrationText: string) => update({ registrationText }),
      choices: choicesOf('registration', 'GtIdeaRecommendation'),
      updateChoice: (key: string, changes: Partial<ISettingsChoice>) =>
        updateChoice('registration', key, changes)
    },
    decision: {
      text: settings.processingText,
      setText: (processingText: string) => update({ processingText }),
      choices: choicesOf('processing', 'GtIdeaDecision'),
      updateChoice: (key: string, changes: Partial<ISettingsChoice>) =>
        updateChoice('processing', key, changes)
    },
    isChecking,
    canCheck: !isChecking && !listError,
    checkLines: check ? getListCheckLines(check.result, check.listTitle, check.failed) : [],
    checkAgain: () => {
      void runCheck(settings.listTitle.trim())
    },
    error,
    isSaving,
    canSave: !isSaving && !nameError && !listError,
    save: () => {
      void saveSettings()
    },
    back: () => {
      navigate({ processId: process.id })
      focusMarked(SETTINGS_FOCUS_TARGET, 'link')
    },
    newProcess: newProcess && {
      ...newProcess,
      intro: format(strings.Idea.NewProcessIntro, process.title),
      canAdd: !newProcess.isSaving && !!newProcess.title.trim() && !!newProcess.listTitle.trim(),
      setTitle: (title: string) => setNewProcess({ ...newProcess, title }),
      setListTitle: (listTitle: string) => setNewProcess({ ...newProcess, listTitle }),
      add: () => {
        void addProcess()
      },
      close: () => setNewProcess(undefined)
    },
    openNewProcess: () => setNewProcess({ title: '', listTitle: '' })
  } as const
}
