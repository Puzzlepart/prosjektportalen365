import { act, cleanup, render, screen } from '@testing-library/react'
import * as React from 'react'
import { getNeededWidth, useNamesOnly } from './useNamesOnly'

/**
 * The measuring that decides whether the phase list shows its steps by name only. jsdom lays
 * nothing out, so the steps carry as inline styles what the stylesheet gives them in a browser
 * (a phase's smallest width, padding and the room it keeps for its decision point; a decision
 * point's width, moved back into that room), and the list's width is set by the test.
 */
const PHASE: React.CSSProperties = {
  flexGrow: 1,
  minWidth: '96px',
  paddingLeft: '8px',
  paddingRight: '8px',
  marginRight: '72px'
}
const POINT: React.CSSProperties = {
  flexGrow: 0,
  boxSizing: 'border-box',
  width: '56px',
  marginLeft: '-64px'
}
// A phase with its decision point: 96 + 16 + 72 and 56 - 64, and a gap of 8 between all steps.
const PAIR = 184 - 8
const LIST: React.CSSProperties = { columnGap: '8px', paddingLeft: '16px' }

/** A list of steps as the phase selector renders it, measured by the hook. */
const Row: React.FC<{ steps: string }> = ({ steps }) => {
  const ref = React.useRef<HTMLUListElement>(null)
  const namesOnly = useNamesOnly(ref, steps)
  return (
    <ul ref={ref} style={LIST} data-names-only={namesOnly}>
      {steps.split(',').map((kind, index) => (
        // In a row of names a phase has no smallest width, as in the stylesheet.
        <li
          key={index}
          style={kind === 'point' ? POINT : { ...PHASE, minWidth: namesOnly ? undefined : '96px' }}
        />
      ))}
    </ul>
  )
}
const FOUR_STEPS = 'phase,point,phase,point'
const namesOnly = () => screen.getByRole('list').getAttribute('data-names-only') === 'true'

describe('useNamesOnly', () => {
  const actual = window.ResizeObserver
  let width = 0
  let resize: () => void

  beforeEach(() => {
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width)
    window.ResizeObserver = class {
      constructor(callback: ResizeObserverCallback) {
        resize = () => callback([], this)
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  })

  afterEach(() => {
    cleanup()
    jest.restoreAllMocks()
    window.ResizeObserver = actual
  })

  it("adds up the steps' smallest widths, padding and margins, and the gaps between them", () => {
    width = 1000
    render(<Row steps={FOUR_STEPS} />)
    expect(getNeededWidth(screen.getByRole('list'))).toBe(2 * PAIR + 3 * 8)
  })

  it('has no width to go by for a row of phases without a smallest width, or an empty row', () => {
    const list = document.createElement('ul')
    expect(getNeededWidth(list)).toBeUndefined()
    for (let i = 0; i < 3; i++) {
      const phase = document.createElement('li')
      phase.style.flexGrow = '1'
      phase.style.paddingLeft = '16px'
      list.appendChild(phase)
    }
    expect(getNeededWidth(list)).toBeUndefined()
  })

  it('shows the sub texts where the steps fit the list, and names only where they do not', () => {
    // The list's own padding is no room for a step: 16 + 376 holds the four steps, 391 does not.
    width = 16 + 2 * PAIR + 3 * 8
    render(<Row steps={FOUR_STEPS} />)
    expect(namesOnly()).toBe(false)
    cleanup()

    width -= 1
    render(<Row steps={FOUR_STEPS} />)
    expect(namesOnly()).toBe(true)
  })

  it('follows the list as it is made narrower and wider, by the width measured with the sub texts', () => {
    width = 600
    render(<Row steps={FOUR_STEPS} />)
    expect(namesOnly()).toBe(false)

    width = 300
    act(() => resize())
    expect(namesOnly()).toBe(true)

    // A row of names has no smallest widths to read: the width it needed is kept.
    width = 320
    act(() => resize())
    expect(namesOnly()).toBe(true)

    width = 600
    act(() => resize())
    expect(namesOnly()).toBe(false)
  })

  it('measures anew when the row gets other steps', () => {
    width = 300
    const { rerender } = render(<Row steps={FOUR_STEPS} />)
    expect(namesOnly()).toBe(true)

    rerender(<Row steps='phase,point' />)
    expect(namesOnly()).toBe(false)

    rerender(<Row steps={FOUR_STEPS} />)
    expect(namesOnly()).toBe(true)
  })

  it('leaves a row of phases alone as it is, however narrow', () => {
    width = 100
    const Phases: React.FC = () => {
      const ref = React.useRef<HTMLUListElement>(null)
      const names = useNamesOnly(ref, 'three phases')
      return (
        <ul ref={ref} style={LIST} data-names-only={names}>
          <li style={{ flexGrow: 1 }} />
          <li style={{ flexGrow: 1 }} />
          <li style={{ flexGrow: 1 }} />
        </ul>
      )
    }
    render(<Phases />)
    expect(namesOnly()).toBe(false)
    act(() => resize())
    expect(namesOnly()).toBe(false)
  })
})
