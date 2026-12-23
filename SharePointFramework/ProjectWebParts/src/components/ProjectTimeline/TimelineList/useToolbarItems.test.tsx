import { act, renderHook, waitFor } from '@testing-library/react'
import * as React from 'react'
import { ProjectTimelineContext } from '../context'
import { useToolbarItems } from './useToolbarItems'

/**
 * The timeline list's commands over the shared hook for new, edit and delete (D52): a new item
 * and an edit open the panel and save through the hook, an edit keeping the item's content
 * type; a deletion goes through the hook, which asks first, and the list is fetched again only
 * when something was deleted. «Rediger» takes exactly one row, «Slett» at least one.
 */

const stubActions = () => ({
  addItem: jest.fn().mockResolvedValue(7),
  updateItem: jest.fn().mockResolvedValue(undefined),
  deleteItems: jest.fn().mockResolvedValue([])
})

function commands(
  selectedItems: Record<string, any>[],
  actions: ReturnType<typeof stubActions> = stubActions()
) {
  const setState = jest.fn()
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <ProjectTimelineContext.Provider
      value={{ props: {}, state: { data: { fields: [] }, timelineConfig: [] }, setState } as any}
    >
      {children}
    </ProjectTimelineContext.Provider>
  )
  const { result } = renderHook(
    () => useToolbarItems({ actions, selectedItems, toggleFilterPanel: jest.fn() }),
    { wrapper }
  )
  return { result, setState, actions }
}

describe("the timeline list's commands", () => {
  it('adds a new item through the shared hook, then closes the panel and fetches the list again', async () => {
    const { result, setState, actions } = commands([])
    act(() => result.current.menuItems[0].onClick(null))
    const { panel } = setState.mock.calls[0][0]
    await act(() => panel.submit.onSubmit({ properties: { Title: 'Ny milepæl' } }))
    expect(actions.addItem).toHaveBeenCalledWith({ Title: 'Ny milepæl' })
    expect(setState).toHaveBeenLastCalledWith(
      expect.objectContaining({ panel: null, selectedItems: [] })
    )
  })

  it('edits the one selected item through the shared hook, keeping its content type', async () => {
    const item = { Id: 4, Title: 'Milepæl', ContentTypeId: '0x0100ABC' }
    const { result, setState, actions } = commands([item])
    act(() => result.current.menuItems[1].onClick(null))
    const { panel } = setState.mock.calls[0][0]
    await act(() => panel.submit.onSubmit({ properties: { Title: 'Endret' } }))
    expect(actions.updateItem).toHaveBeenCalledWith(4, {
      Title: 'Endret',
      ContentTypeId: '0x0100ABC'
    })
  })

  it('offers to edit exactly one row, and to delete at least one', () => {
    const none = commands([]).result.current
    expect(none.menuItems[1].disabled).toBe(true)
    expect(none.farMenuItems[0].disabled).toBe(true)
    const two = commands([{ Id: 1 }, { Id: 2 }]).result.current
    expect(two.menuItems[1].disabled).toBe(true)
    expect(two.farMenuItems[0].disabled).toBe(false)
  })

  it('deletes the selection through the shared hook, and fetches the list again only when something was deleted', async () => {
    const items = [{ Id: 1 }, { Id: 2 }]
    const actions = stubActions()
    const { result, setState } = commands(items, actions)
    // The user said no.
    act(() => result.current.farMenuItems[0].onClick(null))
    await waitFor(() => expect(actions.deleteItems).toHaveBeenCalledWith(items))
    expect(setState).not.toHaveBeenCalled()
    actions.deleteItems.mockResolvedValueOnce([1, 2])
    act(() => result.current.farMenuItems[0].onClick(null))
    await waitFor(() =>
      expect(setState).toHaveBeenCalledWith(expect.objectContaining({ selectedItems: [] }))
    )
  })
})
