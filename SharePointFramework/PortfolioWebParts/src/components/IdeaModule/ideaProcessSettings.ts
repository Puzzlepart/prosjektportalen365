import { IdeaConfigurationModel, SPIdeaConfigurationItem } from 'models'

/** A choice of one of the two steps, as the settings edit it: its text and the value it writes. */
export interface ISettingsChoice {
  key: string
  choice: string
  recommendation: string
}

/** What the settings edit of a process (D43). */
export interface IIdeaProcessSettings {
  title: string
  listTitle: string
  startHeading: string
  startIntro: string
  registrationText: string
  processingText: string
  registration: ISettingsChoice[]
  processing: ISettingsChoice[]
}

/**
 * A process's choices as the settings edit them.
 *
 * @param choices The step's choices, as the process has them
 */
function settingsChoices(choices: IdeaConfigurationModel['registration']): ISettingsChoice[] {
  return choices.map(({ key, choice, recommendation }) => ({
    key,
    choice: choice ?? '',
    recommendation: recommendation ?? ''
  }))
}

/**
 * What the settings show of a process: its name and list, the start page's texts (empty where the
 * module's own are used), the dialogs' texts and the two steps' choices.
 *
 * @param process The process
 */
export function settingsOf(process: IdeaConfigurationModel): IIdeaProcessSettings {
  return {
    title: process.title ?? '',
    listTitle: process.listTitle ?? '',
    startHeading: process.description?.startHeading ?? '',
    startIntro: process.description?.startIntro ?? '',
    registrationText: process.description?.registration ?? '',
    processingText: process.description?.processing ?? '',
    registration: settingsChoices(process.registration),
    processing: settingsChoices(process.processing)
  }
}

/**
 * The choices as Idékonfigurasjon keeps them: an object by key.
 *
 * @param choices The step's choices
 */
function choicesJson(choices: ISettingsChoice[]): string {
  return JSON.stringify(
    Object.fromEntries(
      choices.map(({ key, choice, recommendation }) => [key, { choice, recommendation }])
    )
  )
}

/**
 * The row of Idékonfigurasjon for a process's settings. The texts the settings do not edit stay
 * as they were, and an empty start page text leaves the module's own.
 *
 * @param process The process, as it was read
 * @param settings The settings
 */
export function toConfigurationItem(
  process: Pick<IdeaConfigurationModel, 'description'>,
  settings: IIdeaProcessSettings
): Partial<SPIdeaConfigurationItem> {
  const description = {
    ...process.description,
    registration: settings.registrationText,
    processing: settings.processingText,
    startHeading: settings.startHeading.trim() || undefined,
    startIntro: settings.startIntro.trim() || undefined
  }
  return {
    Title: settings.title.trim(),
    GtIdeaRegistrationList: settings.listTitle.trim(),
    GtDescription: JSON.stringify(description),
    GtIdeaRegistrationChoices: choicesJson(settings.registration),
    GtIdeaProcessingChoices: choicesJson(settings.processing)
  }
}

/**
 * The row of a new process (D43): its name and its list, made by hand (D6), and the texts and
 * choices of the process it is made from, to be changed in its own settings.
 *
 * @param from The process the new one is made from
 * @param title The new process's name
 * @param listTitle The title of the new process's list
 */
export function newProcessItem(
  from: IdeaConfigurationModel,
  title: string,
  listTitle: string
): Partial<SPIdeaConfigurationItem> {
  return toConfigurationItem(from, { ...settingsOf(from), title, listTitle })
}

/**
 * The process as it is after its settings are saved, as the module reads its row.
 *
 * @param process The process, as it was read
 * @param item The row the settings saved
 */
export function savedProcess(
  process: IdeaConfigurationModel,
  item: Partial<SPIdeaConfigurationItem>
): IdeaConfigurationModel {
  return new IdeaConfigurationModel({
    Id: process.id,
    GtIdeaProcessingList: process.processingList,
    ...item
  } as SPIdeaConfigurationItem)
}
