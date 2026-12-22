// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted.
const adapter = { getProjectDataProperties: jest.fn() }
jest.mock('data', () => ({ SPDataAdapter: adapter }))

import { act, renderHook, waitFor } from '@testing-library/react'
import { useProjectDataView } from './useProjectDataView'

/** The read of the project's row in Prosjektdata for the «Prosjektdata» tab, once for the dialog. */
describe('useProjectDataView', () => {
  beforeEach(() => adapter.getProjectDataProperties.mockReset())

  it('reads the row by its id once, and reads it again when asked', async () => {
    const first = { id: 2, fields: [] }
    const second = { id: 2, fields: [{}] }
    adapter.getProjectDataProperties.mockResolvedValueOnce(first).mockResolvedValueOnce(second)
    const { result, rerender } = renderHook(() => useProjectDataView(2))
    expect(result.current.data).toBeUndefined()
    await waitFor(() => expect(result.current.data).toBe(first))
    rerender()
    expect(adapter.getProjectDataProperties).toHaveBeenCalledTimes(1)
    expect(adapter.getProjectDataProperties).toHaveBeenCalledWith(2)
    await act(() => result.current.reload())
    expect(result.current.data).toBe(second)
    expect(result.current.loadFailed).toBe(false)
  })

  it('says so when the row cannot be read', async () => {
    adapter.getProjectDataProperties.mockRejectedValue(new Error('403'))
    const { result } = renderHook(() => useProjectDataView(2))
    await waitFor(() => expect(result.current.loadFailed).toBe(true))
    expect(result.current.data).toBeUndefined()
  })

  it('reads nothing when no project data was found', async () => {
    const { result } = renderHook(() => useProjectDataView(undefined))
    await act(() => result.current.reload())
    expect(adapter.getProjectDataProperties).not.toHaveBeenCalled()
    expect(result.current.data).toBeUndefined()
  })
})
