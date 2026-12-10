/** What a user chose in the module on this device, for one hub (D7, D15). */
export interface IIdeaModuleChoices {
  /**
   * The process the user picked.
   */
  processId?: number

  /**
   * Opens «Alle ideer» rather than the start page.
   */
  openInOverview?: boolean
}

/**
 * The key of a hub's choices in the browser's local storage.
 *
 * @param hubUrl The hub's address
 */
function storageKey(hubUrl: string): string {
  return `pp_ideaModule_${(hubUrl ?? '').toLowerCase()}`
}

/**
 * What the user chose in the module on this device, for the hub: nothing when the browser keeps
 * nothing, or keeps something that is not ours. Nothing about it is stored in SharePoint.
 *
 * @param hubUrl The hub's address
 */
export function readChoices(hubUrl: string): IIdeaModuleChoices {
  try {
    const choices = JSON.parse(window.localStorage.getItem(storageKey(hubUrl)))
    return choices && typeof choices === 'object' ? choices : {}
  } catch {
    return {}
  }
}

/**
 * Keeps the user's choices for the hub on this device. A browser that keeps nothing (a private
 * window, storage turned off or full) forgets them, and the module works as before.
 *
 * @param hubUrl The hub's address
 * @param choices The choices to keep, over those kept before
 */
export function writeChoices(hubUrl: string, choices: IIdeaModuleChoices): IIdeaModuleChoices {
  const merged = { ...readChoices(hubUrl), ...choices }
  try {
    window.localStorage.setItem(storageKey(hubUrl), JSON.stringify(merged))
  } catch {
    // Not kept: the choice holds until the page is left.
  }
  return merged
}
