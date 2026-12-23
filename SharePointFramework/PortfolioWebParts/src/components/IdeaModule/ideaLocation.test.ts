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

  it("reads a process's settings (D16)", () => {
    window.location.hash = '#process=2&view=settings'
    expect(readLocation()).toEqual({ processId: 2, view: 'settings', ideaId: undefined })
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

  it('opens a bare address in the process the user chose (D7), and else in the first (D93)', () => {
    expect(resolveLocation({}, processes, { processId: 3 }, true)).toEqual({
      processId: 3,
      view: undefined,
      ideaId: undefined
    })
    expect(resolveLocation({}, processes, {}, true).processId).toBe(1)
    // A process the user can no longer read is no choice.
    expect(resolveLocation({}, processes, { processId: 9 }, true).processId).toBe(1)
    expect(resolveLocation({}, [], {}, true)).toEqual({})
  })

  it('opens a process with ideas to show before one not moved yet, unless the user chose that (D93)', () => {
    const pair = new IdeaConfigurationModel({
      Id: 8,
      Title: 'Gammel prosess',
      GtIdeaRegistrationList: 'Idéregistrering',
      GtIdeaProcessingList: 'Idébehandling'
    } as any)
    expect(resolveLocation({}, [pair, SECOND], {}, true).processId).toBe(2)
    expect(resolveLocation({}, [pair, SECOND], { processId: 8 }, true).processId).toBe(8)
    expect(resolveLocation({}, [pair], {}, true).processId).toBe(8)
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

describe('resolveLocation, the settings', () => {
  it('opens the settings of a process the user cannot pick, whose list could not be read, but not of a pair (D43)', () => {
    const pair = new IdeaConfigurationModel({
      Id: 4,
      Title: 'Par',
      GtIdeaRegistrationList: 'Idéregistrering',
      GtIdeaProcessingList: 'Idébehandling'
    } as any)
    const all = [FIRST, SECOND, pair]
    expect(resolveLocation({ processId: 2, view: 'settings' }, [FIRST], {}, false, all)).toEqual({
      processId: 2,
      view: 'settings',
      ideaId: undefined
    })
    // Only the settings may name it: a view of its ideas falls back as before.
    expect(resolveLocation({ processId: 2, view: 'all' }, [FIRST], {}, false, all)).toEqual({
      processId: 1,
      view: 'all',
      ideaId: undefined
    })
    expect(
      resolveLocation({ processId: 4, view: 'settings' }, [FIRST], {}, false, all).processId
    ).toBe(1)
    // On a hub with one process, whose address names none.
    expect(resolveLocation({ view: 'settings' }, [], {}, false, [SECOND])).toEqual({
      processId: 2,
      view: 'settings',
      ideaId: undefined
    })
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
