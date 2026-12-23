import { pointerOffset } from './useTabPointer'

/**
 * Where the pointer on the message's lower edge goes, to be above the middle of the tab that
 * shows the project data.
 */
describe('pointerOffset', () => {
  it("is the middle of the tab, measured from the message's left edge", () => {
    expect(pointerOffset(336, 1225, 659, 129)).toBe(388)
    expect(pointerOffset(0, 800, 300, 100)).toBe(350)
  })

  it('follows the tab as the tabs before it change width', () => {
    const narrow = pointerOffset(336, 1225, 640, 129)
    const wide = pointerOffset(336, 1225, 659, 129)
    expect(wide - narrow).toBe(19)
  })

  it("stays on the message's straight edge when the tab's middle is past its corners", () => {
    expect(pointerOffset(336, 1225, 100, 40)).toBe(16)
    expect(pointerOffset(336, 400, 900, 129)).toBe(384)
    // A message narrower than both insets keeps the pointer at the first.
    expect(pointerOffset(0, 20, 300, 100)).toBe(16)
  })

  it('is a whole pixel', () => {
    expect(pointerOffset(0.5, 800, 100.25, 81)).toBe(140)
  })
})
