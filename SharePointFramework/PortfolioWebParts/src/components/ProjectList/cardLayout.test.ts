import { CARD_GAP, CARD_MIN_WIDTH, ROW_INSET, getCardLayout } from './cardLayout'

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

  it('never puts more on a row than it holds, gaps and the shadows at its sides included', () => {
    for (let width = CARD_MIN_WIDTH + 2 * ROW_INSET; width <= 2400; width++) {
      const { itemsPerRow, cardWidth } = getCardLayout(width)
      expect(cardWidth).toBeGreaterThanOrEqual(CARD_MIN_WIDTH)
      expect(itemsPerRow * cardWidth + (itemsPerRow - 1) * CARD_GAP).toBeLessThanOrEqual(
        width - 2 * ROW_INSET
      )
      // One card more would not have fitted at its least width.
      expect((itemsPerRow + 1) * CARD_MIN_WIDTH + itemsPerRow * CARD_GAP).toBeGreaterThan(
        width - 2 * ROW_INSET
      )
    }
  })
})
