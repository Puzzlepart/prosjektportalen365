import { IdeaConfigurationModel } from 'models'
import {
  getLocationHash,
  getPickableProcesses,
  isPlainClick,
  readLocation,
  resolveLocation
} from './ideaLocation'

/**
 * A process on one list.
 *
 * @param id The process's id
 */
function processWith(id: number) {
  return new IdeaConfigurationModel({
    Id: id,
    Title: `Prosess ${id}`,
    GtIdeaRegistrationList: `Ideer ${id}`
  } as any)
}

const [FIRST, SECOND, THIRD] = [processWith(1), processWith(2), processWith(3)]

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('readLocation', () => {
  it('reads the process, the view and the idea from the fragment', () => {
    window.location.hash = '#process=2&view=recommend&ideaId=5'
    expect(readLocation()).toEqual({ processId: 2, view: 'recommend', ideaId: 5 })
  })

  it('reads an idea from the query, as older links name it, and leaves out what it does not know', () => {
    window.history.replaceState(null, '', '/?ideaId=9#viewId=3&view=unknown')
    expect(readLocation()).toEqual({ processId: undefined, view: undefined, ideaId: 9 })
  })
})

describe('getLocationHash', () => {
  it('names the process only on a hub with several', () => {
    const target = { processId: 2, view: 'all' as const, ideaId: 5 }
    expect(getLocationHash(target, true)).toBe('#process=2&view=all&ideaId=5')
    expect(getLocationHash(target, false)).toBe('#view=all&ideaId=5')
    expect(getLocationHash({ processId: 2 }, false)).toBe('#')
  })
})

describe('resolveLocation', () => {
  const processes = [FIRST, SECOND, THIRD]

  it('shows the process the address names', () => {
    expect(
      resolveLocation({ processId: 2, view: 'mine' }, processes, { processId: 3 }, true)
    ).toEqual({ processId: 2, view: 'mine', ideaId: undefined })
  })

  it('shows a view or an idea without a process in the first, as from a hub with one process', () => {
    expect(resolveLocation({ ideaId: 5 }, processes, { processId: 3 }, true)).toEqual({
      processId: 1,
      view: undefined,
      ideaId: 5
    })
  })

  it('opens a bare address in the process the user chose, and else the picker (D7)', () => {
    expect(resolveLocation({}, processes, { processId: 3 }, true)).toEqual({
      processId: 3,
      view: undefined,
      ideaId: undefined
    })
    expect(resolveLocation({}, processes, {}, true)).toEqual({})
    expect(resolveLocation({}, processes, { processId: 9 }, true)).toEqual({})
  })

  it('opens the only process there is', () => {
    expect(resolveLocation({}, [SECOND], {}, true)).toEqual({
      processId: 2,
      view: undefined,
      ideaId: undefined
    })
  })

  it('opens «Alle ideer» from a bare address at the start, for a user who chose it (D15)', () => {
    const choices = { processId: 2, openInOverview: true }
    expect(resolveLocation({}, processes, choices, true)).toEqual({ processId: 2, view: 'all' })
    // Back to the start page from the menu, and a view the address names, stay as they are.
    expect(resolveLocation({ processId: 2 }, processes, choices, false).view).toBeUndefined()
    expect(resolveLocation({ view: 'mine' }, processes, choices, true).view).toBe('mine')
  })
})

describe('getPickableProcesses', () => {
  it('leaves out a process whose list could not be read', () => {
    expect(
      getPickableProcesses([FIRST, SECOND, THIRD], {
        1: { list: { listItems: [], listColumns: [] } },
        2: { failed: true },
        3: { legacyLists: [] }
      })
    ).toEqual([FIRST, THIRD])
  })
})

describe('isPlainClick', () => {
  it('is a left click without a modifier key', () => {
    const click = { button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false }
    expect(isPlainClick(click as any)).toBe(true)
    expect(isPlainClick({ ...click, metaKey: true } as any)).toBe(false)
    expect(isPlainClick({ ...click, button: 1 } as any)).toBe(false)
  })
})
