import { CARD_GAP, CARD_MIN_WIDTH, MAX_CARDS_PER_ROW, ROW_INSET, getCardLayout } from './cardLayout'

describe('getCardLayout', () => {
  it('shares the row between as many cards as fit at their least width', () => {
    // The front page's web part at 1920, 1440 and 760 pixels, and a phone's.
    expect(getCardLayout(1172)).toEqual({ itemsPerRow: 4, cardWidth: 282 })
    expect(getCardLayout(946)).toEqual({ itemsPerRow: 3, cardWidth: 304 })
    expect(getCardLayout(696)).toEqual({ itemsPerRow: 2, cardWidth: 338 })
    expect(getCardLayout(343)).toEqual({ itemsPerRow: 1, cardWidth: 335 })
  })

  it('gives a card its least width where the row has less, before the list is measured too', () => {
    expect(getCardLayout(0)).toEqual({ itemsPerRow: 1, cardWidth: CARD_MIN_WIDTH })
    expect(getCardLayout(200)).toEqual({ itemsPerRow: 1, cardWidth: CARD_MIN_WIDTH })
  })

  it('never puts more on a row than it holds, gaps, shadows and a scroll bar included, and at most four', () => {
    for (const scrollbar of [0, 15, 17]) {
      for (let width = CARD_MIN_WIDTH + 2 * ROW_INSET + scrollbar; width <= 2400; width++) {
        const { itemsPerRow, cardWidth } = getCardLayout(width, scrollbar)
        const room = width - scrollbar - 2 * ROW_INSET
        expect(cardWidth).toBeGreaterThanOrEqual(CARD_MIN_WIDTH)
        expect(itemsPerRow).toBeLessThanOrEqual(MAX_CARDS_PER_ROW)
        expect(itemsPerRow * cardWidth + (itemsPerRow - 1) * CARD_GAP).toBeLessThanOrEqual(room)
        // One card more would not have fitted at its least width, unless the row holds four.
        if (itemsPerRow < MAX_CARDS_PER_ROW) {
          expect((itemsPerRow + 1) * CARD_MIN_WIDTH + itemsPerRow * CARD_GAP).toBeGreaterThan(room)
        }
      }
    }
  })

  it("keeps four cards in the front page's width when the list scrolls with a scroll bar of its own", () => {
    // 1172 pixels: four cards of 282 without a scroll bar; a 17 pixel bar took the room of the
    // fourth, which was drawn over the row under it, until the bar was reckoned with. Wider, four
    // cards share the row.
    expect(getCardLayout(1172, 17)).toEqual({ itemsPerRow: 4, cardWidth: 277 })
    expect(getCardLayout(1600)).toEqual({ itemsPerRow: 4, cardWidth: 389 })
  })
})
