import {
  DEFAULT_DECISION_POINT_COLORS,
  DEFAULT_PHASE_COLORS,
  getPhaseRestColor,
  getPhaseTextColor
} from './phaseColors'

/**
 * The colours the phase selector gives a step, shared with the portfolio's phase mark: the
 * term's own colour, otherwise teal for a decision point and the level's colour for a phase.
 */
describe('phaseColors', () => {
  it("gives a phase its level's colour at rest, and the project level's without a level", () => {
    expect(getPhaseRestColor({ PhaseLevel: 'Portfolio' }, false)).toBe(
      DEFAULT_PHASE_COLORS.portfolio[0]
    )
    expect(getPhaseRestColor({ PhaseLevel: ' project ' }, false)).toBe(
      DEFAULT_PHASE_COLORS.project[0]
    )
    expect(getPhaseRestColor({}, false)).toBe(DEFAULT_PHASE_COLORS.project[0])
    expect(getPhaseRestColor({ PhaseLevel: 'Program' }, false)).toBe(
      DEFAULT_PHASE_COLORS.project[0]
    )
    expect(getPhaseRestColor(undefined, false)).toBe(DEFAULT_PHASE_COLORS.project[0])
  })

  it('gives a decision point teal, whatever its level', () => {
    expect(getPhaseRestColor({}, true)).toBe(DEFAULT_DECISION_POINT_COLORS[0])
    expect(getPhaseRestColor({ PhaseLevel: 'Portfolio' }, true)).toBe(
      DEFAULT_DECISION_POINT_COLORS[0]
    )
  })

  it("lets the term's own colour win, for a phase and for a decision point", () => {
    expect(getPhaseRestColor({ PhaseColor: '#123456', PhaseLevel: 'Portfolio' }, false)).toBe(
      '#123456'
    )
    expect(getPhaseRestColor({ PhaseColor: ' #abcdef ' }, true)).toBe('#abcdef')
    expect(getPhaseRestColor({ PhaseColor: ' ' }, true)).toBe(DEFAULT_DECISION_POINT_COLORS[0])
  })

  it('chooses black text on the light colours and white on the dark ones (WCAG 1.4.3)', () => {
    for (const colors of [...Object.values(DEFAULT_PHASE_COLORS), DEFAULT_DECISION_POINT_COLORS]) {
      expect(getPhaseTextColor([colors[0], colors[1]])).toBe('#000000')
      expect(getPhaseTextColor([colors[2], colors[3]])).toBe('#ffffff')
    }
  })
})
