/** A card's least width: the width every card had until 1.16. */
export const CARD_MIN_WIDTH = 240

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
 * least width, sharing the row between them, so the cards fill the web part's width as the search
 * box over them does. Until 1.16 the cards kept 240 pixels in at most 1024, which left the right
 * side of a wider web part empty, and the count (`width / 242`) left no room for the gaps, which
 * the 1024 pixels hid.
 *
 * @param width The list's width
 */
export function getCardLayout(width: number): { itemsPerRow: number; cardWidth: number } {
  const room = Math.max(CARD_MIN_WIDTH, width - 2 * ROW_INSET)
  const itemsPerRow = Math.max(1, Math.floor((room + CARD_GAP) / (CARD_MIN_WIDTH + CARD_GAP)))
  const cardWidth = Math.floor((room - CARD_GAP * (itemsPerRow - 1)) / itemsPerRow)
  return { itemsPerRow, cardWidth }
}
