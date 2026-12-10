import resource from 'SharedResources'

/** SharePoint fields and defaults for an idea-module configuration item. */
export class SPIdeaConfigurationItem {
  public Id: number = null
  public Title: string = ''
  public GtDescription: string = null
  public GtIdeaProcessingList: string = resource.Lists_IdeaProcessing_Title
  public GtIdeaRegistrationList: string = resource.Lists_IdeaRegistration_Title
  public GtIdeaProcessingChoices: string = null
  public GtIdeaRegistrationChoices: string = null
  public get fields(): string[] {
    return Object.keys(this)
  }
}

/** One of the old lists of an idea process not moved yet, which the module links to. */
export interface ILegacyIdeaList {
  /**
   * The list's title.
   */
  title: string

  /**
   * The address of the list's default view, relative to the server.
   */
  url: string
}

/**
 * A JSON field of a configuration row, or `null` when it is empty or not valid JSON: one row
 * written by hand must not keep the module from showing the others.
 *
 * @param value The field's text
 */
function parseJsonField(value: string): any {
  if (!value) return null
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

/**
 * One idea process, read from its row in Idékonfigurasjon: the list its ideas are in, the texts
 * of the dialogs, and the choices of the recommendation and the decision. A row that names a
 * processing list too is a pair of the old lists that has not been moved yet (D24).
 */
export class IdeaConfigurationModel {
  public id: number
  public title: string

  /**
   * The texts of the process, from its JSON field: the dialogs' texts, and the start page's heading
   * and sentence, which the module's own replace while they are empty.
   */
  public description: {
    registration: string
    processing: string
    projectData: string
    startHeading?: string
    startIntro?: string
  }
  public processingList: string
  public registrationList: string
  public processing: { key: string; choice: string; recommendation?: string }[] = []
  public registration: { key: string; choice: string; recommendation?: string }[] = []

  /**
   * Parse an idea configuration item's JSON fields.
   */
  constructor(item: SPIdeaConfigurationItem) {
    this.id = item.Id
    this.title = item.Title
    this.description = parseJsonField(item.GtDescription) || {
      registration: '',
      processing: '',
      projectData: ''
    }
    this.processingList = item.GtIdeaProcessingList?.trim() || null
    this.registrationList = item.GtIdeaRegistrationList?.trim() || null

    const processingChoices = parseJsonField(item.GtIdeaProcessingChoices) || {}
    const registrationChoices = parseJsonField(item.GtIdeaRegistrationChoices) || {}

    if (processingChoices && typeof processingChoices === 'object') {
      this.processing = Object.keys(processingChoices).map((key) => ({
        key,
        choice: processingChoices[key]?.choice,
        recommendation: processingChoices[key]?.recommendation
      }))
    }

    if (registrationChoices && typeof registrationChoices === 'object') {
      this.registration = Object.keys(registrationChoices).map((key) => ({
        key,
        choice: registrationChoices[key]?.choice,
        recommendation: registrationChoices[key]?.recommendation
      }))
    }
  }

  /**
   * The list the process's ideas are in: its one idea list, or a pair's registration list.
   */
  public get listTitle(): string {
    return this.registrationList
  }

  /**
   * Whether the process is on one list. A pair the move script has not moved yet names a
   * processing list too, and the module shows no ideas for it (D2).
   */
  public get isMoved(): boolean {
    return !this.processingList
  }
}

/** Outcomes available when evaluating an idea. */
export enum Choice {
  Approve = 'approve',
  Consideration = 'consideration',
  Reject = 'reject'
}
