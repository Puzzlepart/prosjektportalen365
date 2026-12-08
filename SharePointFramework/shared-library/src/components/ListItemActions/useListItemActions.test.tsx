import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { TelemetryProvider } from '../../telemetry'
import { countedTelemetry, startTestTelemetry } from '../../telemetry/__fixtures__/testFixtures'
import { format } from '../../util/format'
import { IListItemActionsOptions, useListItemActions } from '.'

/**
 * Adding, updating and deleting a list's items, as the dynamic list and the idea module do: a new
 * item gets the fields every new item gets besides the form's; a deletion is asked about in the
 * library's dialog first, never the browser's own, and its outcome told; a failure is counted once
 * for the web part, a failed save thrown on to the form and a failed deletion told. What each list
 * does with the outcome is tested with the list.
 */

/** A stand-in for the web's lists: it records the calls and answers as SharePoint would. */
function webWith(answers: { add?: jest.Mock; update?: jest.Mock; remove?: jest.Mock } = {}) {
  const add = answers.add ?? jest.fn(() => Promise.resolve({ ID: 7, Title: 'Ny risiko' }))
  const update = answers.update ?? jest.fn(() => Promise.resolve())
  const remove = answers.remove ?? jest.fn(() => Promise.resolve())
  const getById = (id: number) => ({
    update: (properties: Record<string, any>) => update(id, properties),
    delete: () => remove(id)
  })
  const getByTitle = jest.fn(() => ({ items: { add, getById } }))
  return { web: { lists: { getByTitle } } as any, add, update, remove, getByTitle }
}

/** Renders the hook with its dialog in a web part, and gives a way to reach its calls. */
function renderActions(options: Omit<IListItemActionsOptions, 'listName'>) {
  let actions: ReturnType<typeof useListItemActions>
  /** Renders the dialog where the list renders its dialogs. */
  const Host: React.FC = () => {
    actions = useListItemActions({ listName: 'Risikoer', ...options })
    return actions.confirmDialog
  }
  render(
    <TelemetryProvider component='DynamicListWebPart'>
      <Host />
    </TelemetryProvider>
  )
  return () => actions
}

/** Starts a deletion of the items; the result settles once the dialog is answered. */
function startDeleting(actions: () => ReturnType<typeof useListItemActions>, items: any[]) {
  let deleted: Promise<number[]>
  act(() => {
    deleted = actions().deleteItems(items)
  })
  return deleted
}

/** An error as PnPjs gives it for a request SharePoint refused. */
function refused(message: string, status: number) {
  return Object.assign(new Error(message), { status })
}

beforeEach(() => startTestTelemetry())

afterEach(async () => {
  cleanup()
  // The dialog keeps a timer for its closing; let it settle before the next test.
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
  jest.clearAllMocks()
})

describe('useListItemActions', () => {
  it('adds an item with the form’s fields and the fields every new item gets, and gives its id', async () => {
    const { web, add, getByTitle } = webWith()
    const actions = renderActions({
      web,
      newItemProperties: { GtSiteId: 'a1', GtSiteTitle: 'Alfa' }
    })
    await expect(actions().addItem({ Title: 'Ny risiko' })).resolves.toBe(7)
    expect(getByTitle).toHaveBeenCalledWith('Risikoer')
    expect(add).toHaveBeenCalledWith({ Title: 'Ny risiko', GtSiteId: 'a1', GtSiteTitle: 'Alfa' })
  })

  it('updates the item by its id with the form’s fields only', async () => {
    const { web, update } = webWith()
    const actions = renderActions({ web, newItemProperties: { GtSiteId: 'a1' } })
    await actions().updateItem(12, { Title: 'Endret' })
    expect(update).toHaveBeenCalledWith(12, { Title: 'Endret' })
  })

  it('throws a failed save on to the form, and counts it once', async () => {
    const error = refused('Access denied.', 403)
    const failing = jest.fn(() => Promise.reject(error))
    const { web } = webWith({ add: failing, update: failing })
    const notify = jest.fn()
    const actions = renderActions({ web, notify })
    await expect(actions().addItem({ Title: 'Ny risiko' })).rejects.toBe(error)
    await expect(actions().updateItem(12, { Title: 'Endret' })).rejects.toBe(error)
    // The form shows the failure; a toast as well would tell it twice.
    expect(notify).not.toHaveBeenCalled()
    expect(countedTelemetry().errors).toEqual({ 'DynamicListWebPart permission_denied 403': 2 })
  })

  it('asks in the library’s dialog first, then deletes the items, tells how many and gives their ids', async () => {
    const { web, remove } = webWith()
    const notify = jest.fn()
    const actions = renderActions({ web, notify })
    const deleted = startDeleting(actions, [{ Id: 1 }, { Id: 2 }])
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveAccessibleName(strings.ListDeleteConfirmTitle)
    expect(dialog).toHaveAccessibleDescription(format(strings.ListDeleteConfirmTextMultiple, 2))
    expect(remove).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: strings.ListDeleteButton }))
    await expect(deleted).resolves.toEqual([1, 2])
    expect(remove.mock.calls).toEqual([[1], [2]])
    expect(notify).toHaveBeenCalledWith('success', format(strings.ListItemsDeleted, 2))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('asks about one item in the singular, and tells that it was deleted', async () => {
    const { web, remove } = webWith()
    const notify = jest.fn()
    const actions = renderActions({ web, notify })
    const deleted = startDeleting(actions, [{ Id: 5, Title: 'Alfa' }])
    expect(await screen.findByRole('dialog')).toHaveAccessibleDescription(
      format(strings.ListDeleteConfirmText, 1)
    )
    fireEvent.click(screen.getByRole('button', { name: strings.ListDeleteButton }))
    await expect(deleted).resolves.toEqual([5])
    expect(remove).toHaveBeenCalledWith(5)
    expect(notify).toHaveBeenCalledWith('success', strings.ListItemDeleted)
  })

  it('deletes nothing when the user cancels, or closes the dialog with Escape', async () => {
    const { web, remove } = webWith()
    const notify = jest.fn()
    const actions = renderActions({ web, notify })
    const cancelled = startDeleting(actions, [{ Id: 1 }])
    fireEvent.click(await screen.findByRole('button', { name: strings.ListCancelButton }))
    await expect(cancelled).resolves.toEqual([])
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const closed = startDeleting(actions, [{ Id: 1 }])
    fireEvent.keyDown(await screen.findByRole('dialog'), { key: 'Escape' })
    await expect(closed).resolves.toEqual([])
    expect(remove).not.toHaveBeenCalled()
    expect(notify).not.toHaveBeenCalled()
  })

  it('tells why a deletion failed, counts it once and gives no ids', async () => {
    const remove = jest.fn(() => Promise.reject(refused('Access denied.', 403)))
    const { web } = webWith({ remove })
    const notify = jest.fn()
    const actions = renderActions({ web, notify })
    const deleted = startDeleting(actions, [{ Id: 1 }, { Id: 2 }])
    fireEvent.click(await screen.findByRole('button', { name: strings.ListDeleteButton }))
    await expect(deleted).resolves.toEqual([])
    expect(notify).toHaveBeenCalledTimes(1)
    expect(notify).toHaveBeenCalledWith('error', strings.ListDeleteFailed, 'Access denied.')
    expect(countedTelemetry().errors).toEqual({ 'DynamicListWebPart permission_denied 403': 1 })
  })

  it('asks nothing and deletes nothing when no item has an id', async () => {
    const { web, remove } = webWith()
    const actions = renderActions({ web })
    await expect(actions().deleteItems([{ Title: 'Uten id' }])).resolves.toEqual([])
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(remove).not.toHaveBeenCalled()
  })
})
