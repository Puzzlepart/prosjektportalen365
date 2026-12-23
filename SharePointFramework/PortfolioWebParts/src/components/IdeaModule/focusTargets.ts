/**
 * Marks «Registrer ny idé» on the start page and in the overview's toolbar (D101), where the focus
 * goes when the form or the receipt closes.
 */
export const REGISTER_FOCUS_TARGET = 'data-idea-register'

/** Marks the dropdown of processes, which keeps the focus when a process is picked. */
export const PROCESS_FOCUS_TARGET = 'data-idea-process'

/** Marks the idea page's «Rediger», where the focus goes when the form closes. */
export const EDIT_FOCUS_TARGET = 'data-idea-edit'

/** Marks the idea page's title, where the focus goes after «Se idéen» and after a step is saved. */
export const TITLE_FOCUS_TARGET = 'data-idea-title'

/** Marks the idea page's «Sett anbefaling», where the focus goes when its dialog is cancelled. */
export const RECOMMEND_FOCUS_TARGET = 'data-idea-recommend'

/** Marks the idea page's «Sett beslutning», where the focus goes when its dialog is cancelled. */
export const DECIDE_FOCUS_TARGET = 'data-idea-decide'

/**
 * Marks the idea page's «Opprett prosjektdata» or «Rediger prosjektdata», where the focus goes
 * when the project data form closes.
 */
export const PROJECT_DATA_FOCUS_TARGET = 'data-idea-project-data'

/**
 * Marks the idea page's «Vurder idé» and the score of an idea's row in the overview, by the idea's
 * id, where the focus goes when the scoring drawer closes.
 */
export const SCORE_FOCUS_TARGET = 'data-idea-score'

/**
 * Marks a process's settings: their heading (`heading`), where the focus goes as they open, and
 * the link or button that opens them (`link`), where it goes back as they close.
 */
export const SETTINGS_FOCUS_TARGET = 'data-idea-settings'

/**
 * Marks the menu's button beside the content, shown while the menu is closed: where a view opened
 * from the start page takes the focus then, as it takes it on the menu's current view while the
 * menu is open (`useNavigationFocus`).
 */
export const CONTENT_MENU_FOCUS_TARGET = 'data-idea-content-menu'

/**
 * Gives the focus to the element marked with an attribute, once the page has drawn it: a panel or
 * dialog that closes gives the focus back only after keyboard use (Fluent's restorer), and the
 * element that opened it may have been drawn anew (WCAG 2.4.3). An element in the overview kept
 * behind an idea (`inert`) is passed over: a row's score is marked as the idea page's button is.
 *
 * @param attribute The attribute that marks the element
 * @param value The attribute's value, when several elements are marked
 */
export function focusMarked(attribute: string, value?: string | number) {
  const selector = value === undefined ? `[${attribute}]` : `[${attribute}="${value}"]`
  requestAnimationFrame(() =>
    Array.from(document.querySelectorAll<HTMLElement>(selector))
      .find((element) => !element.closest('[inert]'))
      ?.focus()
  )
}
