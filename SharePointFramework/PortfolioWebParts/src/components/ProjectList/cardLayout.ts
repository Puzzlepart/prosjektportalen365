/** A card's least width: the width every card had until 1.16. */
export const CARD_MIN_WIDTH = 240

/** The most cards a row holds: four, as the front page's project list had until 1.16. */
export const MAX_CARDS_PER_ROW = 4

/** The space between two cards in a row. */
export const CARD_GAP = 12

/**
 * The row's offset from the list's left edge (`.projectRow` in `ProjectList.module.scss`), kept
 * free at its right edge too: the list hides what goes past its sides, the cards' shadows with it.
 */
export const ROW_INSET = 4

/**
 * The CSS variable the card's sizes are reckoned from (`ProjectCard`, `ProjectCardHeader`), set
 * by the list of cards. A card outside it, as the project card web part's, keeps 240 pixels.
 */
export const CARD_WIDTH_VARIABLE = '--pp-project-card-width'

/**
 * How many cards a row of the given width holds and how wide each is: as many as fit at their
 * least width, at most four, sharing the row between them, so the cards fill the web part's width
 * as the search box over them does. Until 1.16 the cards kept 240 pixels in at most 1024, which left
 * the right side of a wider web part empty, and the count (`width / 242`) left no room for the gaps,
 * which the 1024 pixels hid.
 *
 * @param width The list's width
 * @param scrollbarWidth The width the list's scroll bar takes from its rows, where the list scrolls:
 * without it the last card of a row did not fit, and was drawn over the row under it
 */
export function getCardLayout(
  width: number,
  scrollbarWidth = 0
): { itemsPerRow: number; cardWidth: number } {
  const room = Math.max(CARD_MIN_WIDTH, width - scrollbarWidth - 2 * ROW_INSET)
  const fits = Math.floor((room + CARD_GAP) / (CARD_MIN_WIDTH + CARD_GAP))
  const itemsPerRow = Math.max(1, Math.min(MAX_CARDS_PER_ROW, fits))
  const cardWidth = Math.floor((room - CARD_GAP * (itemsPerRow - 1)) / itemsPerRow)
  return { itemsPerRow, cardWidth }
}

let measuredScrollbarWidth: number | undefined

/**
 * The width a scroll bar takes from what it scrolls, in this browser: none where scroll bars lie
 * over the content (macOS with a trackpad, phones), some 15 to 17 pixels where they take room of
 * their own (Windows, macOS with a mouse). Measured once, on a box made for it.
 */
export function getScrollbarWidth(): number {
  if (measuredScrollbarWidth !== undefined) return measuredScrollbarWidth
  if (typeof document === 'undefined' || !document.body) return 0
  const box = document.createElement('div')
  box.style.cssText = 'position:absolute;top:-9999px;width:100px;height:100px;overflow:scroll'
  document.body.appendChild(box)
  measuredScrollbarWidth = Math.max(0, box.offsetWidth - box.clientWidth)
  document.body.removeChild(box)
  return measuredScrollbarWidth
}
