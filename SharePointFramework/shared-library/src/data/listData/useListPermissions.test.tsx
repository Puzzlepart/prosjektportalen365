import { render, waitFor } from '@testing-library/react'
import * as React from 'react'
import { TelemetryProvider } from '../../telemetry'
import { countedTelemetry, startTestTelemetry } from '../../telemetry/__fixtures__/testFixtures'
import { IListPermissions, useListPermissions } from './useListPermissions'

/**
 * What the current user may do with a list's items, as SharePoint answers for the list: the
 * dynamic list's new, edit and delete buttons follow it. The stand-in web answers the three
 * questions in the order the hook asks them: add, edit, delete.
 */
const NONE = { canAdd: false, canEdit: false, canDelete: false }

/** A stand-in web whose lists answer with `answer(listName)`. */
function webAnswering(answer: (listName: string) => jest.Mock) {
  const getByTitle = jest.fn((listName: string) => ({
    currentUserHasPermissions: answer(listName)
  }))
  return { lists: { getByTitle } } as any
}

/** The answers in the order asked: add, edit, delete. */
const answers = (...values: boolean[]) =>
  values.reduce((mock, value) => mock.mockResolvedValueOnce(value), jest.fn())

/** Renders the hook in a web part, and gives what it returned, render by render. */
function renderPermissions(web: any, listName?: string) {
  const seen: IListPermissions[] = []
  /** Records each answer. */
  const Probe: React.FC<{ web: any; listName?: string }> = (props) => {
    seen.push(useListPermissions(props.web, props.listName))
    return null
  }
  const element = (name?: string) => (
    <TelemetryProvider component='DynamicListWebPart'>
      <Probe web={web} listName={name} />
    </TelemetryProvider>
  )
  const { rerender } = render(element(listName))
  return {
    seen,
    last: () => seen[seen.length - 1],
    showList: (name: string) => rerender(element(name))
  }
}

beforeEach(() => startTestTelemetry())

describe('useListPermissions', () => {
  it('allows what SharePoint answers for the list, and nothing until it has', async () => {
    const web = webAnswering(() => answers(true, false, true))
    const { seen, last } = renderPermissions(web, 'Risikoer')
    expect(seen[0]).toEqual({ ...NONE, isLoading: true })
    await waitFor(() =>
      expect(last()).toEqual({ canAdd: true, canEdit: false, canDelete: true, isLoading: false })
    )
    expect(web.lists.getByTitle).toHaveBeenCalledWith('Risikoer')
    expect(countedTelemetry().errors).toEqual({})
  })

  it('allows nothing without a list, and asks nothing', async () => {
    const web = webAnswering(() => answers(true, true, true))
    const { last } = renderPermissions(web)
    await waitFor(() => expect(last()).toEqual({ ...NONE, isLoading: false }))
    expect(web.lists.getByTitle).not.toHaveBeenCalled()
  })

  it('allows nothing when SharePoint cannot answer, and counts that once', async () => {
    const refused = Object.assign(new Error('Access denied.'), { status: 403 })
    const web = webAnswering(() => jest.fn().mockRejectedValue(refused))
    const { last } = renderPermissions(web, 'Risikoer')
    await waitFor(() => expect(last()).toEqual({ ...NONE, isLoading: false }))
    expect(countedTelemetry().errors).toEqual({ 'DynamicListWebPart permission_denied 403': 1 })
  })

  it('keeps to the list shown when the answer for a list shown before comes last', async () => {
    let answerEarlierList: () => void
    const late = new Promise<boolean>((resolve) => (answerEarlierList = () => resolve(true)))
    const web = webAnswering((listName) =>
      listName === 'Risikoer' ? jest.fn(() => late) : answers(false, false, false)
    )
    const { last, showList } = renderPermissions(web, 'Risikoer')
    showList('Gevinster')
    await waitFor(() => expect(last()).toEqual({ ...NONE, isLoading: false }))
    answerEarlierList()
    await late
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(last()).toEqual({ ...NONE, isLoading: false })
  })
})
