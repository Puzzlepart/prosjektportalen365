import { renderHook } from '@testing-library/react'
import resource from 'SharedResources'
import * as React from 'react'
import { ProjectPhasesContext } from './context'
import { useModifyCurrentPhaseView } from './useModifyCurrentPhaseView'

/**
 * Which view of the documents library a phase change filters on the new phase: the one the web
 * part is configured with, or the project template's own when no view has that name, as in the
 * projects set up with 1.12.0 to 1.15.1.
 */
const TEMPLATE_VIEW = resource.View_CurrentPhase_DisplayName
const ALL_DOCUMENTS = resource.View_AllDocuments_DisplayName

/** A view's query as the hook writes it: the view's own sorting and the filter on a phase. */
function queryFor(phaseName: string) {
  return `<OrderBy><FieldRef Name="LinkFilename"/></OrderBy><Where><Eq><FieldRef Name='GtProjectPhase' /><Value Type='Text'>${phaseName}</Value></Eq></Where>`
}

/**
 * Changes the phase from "Konsept" to "Planlegge" and returns the new query of each view that was
 * changed, by the view's title.
 *
 * @param currentPhaseViewName The view name stored in the web part
 * @param titles The titles of the library's views
 */
async function changePhase(currentPhaseViewName: string, titles: string[]) {
  const changed: Record<string, string> = {}
  const views = {
    select: () => () =>
      Promise.resolve(
        titles.map((Title) => ({ Id: `id of ${Title}`, Title, ViewQuery: queryFor('Konsept') }))
      ),
    getById: (id: string) => ({
      update: ({ ViewQuery }: { ViewQuery: string }) => {
        changed[id.replace('id of ', '')] = ViewQuery
        return Promise.resolve()
      }
    })
  }
  const lists = { [resource.Lists_Documents_Title]: { views } }
  const context: any = {
    state: { confirmPhase: { name: 'Planlegge' } },
    props: { currentPhaseViewName, sp: { web: { lists: { getByTitle: (t: string) => lists[t] } } } }
  }
  const { result } = renderHook(() => useModifyCurrentPhaseView(), {
    wrapper: ({ children }) => (
      <ProjectPhasesContext.Provider value={context}>{children}</ProjectPhasesContext.Provider>
    )
  })
  await result.current()
  return changed
}

describe('useModifyCurrentPhaseView', () => {
  it('filters the view the web part is configured with, and keeps its sorting', async () => {
    const titles = [ALL_DOCUMENTS, TEMPLATE_VIEW, 'Dokumenter i fasen']
    expect(await changePhase('Dokumenter i fasen', titles)).toEqual({
      'Dokumenter i fasen': queryFor('Planlegge')
    })
  })

  // The second name differs from the view's only by case, as the one English projects have stored.
  it.each(['Nåværende fase', 'Gjeldende Fase'])(
    "filters the template's view when no view is named «%s»",
    async (storedName) => {
      expect(await changePhase(storedName, [ALL_DOCUMENTS, TEMPLATE_VIEW])).toEqual({
        [TEMPLATE_VIEW]: queryFor('Planlegge')
      })
    }
  )

  it('filters no view when the setting is emptied', async () => {
    expect(await changePhase('', [ALL_DOCUMENTS, TEMPLATE_VIEW])).toEqual({})
  })

  it('changes nothing when the library has neither view', async () => {
    expect(await changePhase('Nåværende fase', [ALL_DOCUMENTS])).toEqual({})
  })
})
