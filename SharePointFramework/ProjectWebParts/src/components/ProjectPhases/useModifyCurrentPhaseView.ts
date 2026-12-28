import { useContext } from 'react'
import { ProjectPhasesContext } from './context'
import resource from 'SharedResources'

/**
 * Hook for modifying the current phase view to only show documents for the current phase. The view
 * is the one the web part is configured with, or the project template's own when no view has that
 * name. An emptied setting filters no view.
 */
export function useModifyCurrentPhaseView() {
  const { props, state } = useContext(ProjectPhasesContext)
  return async () => {
    if (!props.currentPhaseViewName) return
    const documentsViews = props.sp.web.lists.getByTitle(resource.Lists_Documents_Title).views
    const views = await documentsViews.select('Id', 'Title', 'ViewQuery')<
      { Id: string; Title: string; ViewQuery: string }[]
    >()
    const findView = (title: string) => views.find((view) => view.Title === title)
    // Projects set up with 1.12.0 to 1.15.1 have a name stored that no view has: «Nåværende fase»,
    // in English «Current Phase» for the view «Current phase».
    const documentsFrontpageView =
      findView(props.currentPhaseViewName) ?? findView(resource.View_CurrentPhase_DisplayName)
    if (!documentsFrontpageView) return
    const viewQueryDom = new DOMParser().parseFromString(
      `<Query> ${documentsFrontpageView.ViewQuery}</Query> `,
      'text/xml'
    )
    const orderByDomElement = viewQueryDom.getElementsByTagName('OrderBy')[0]
    const orderBy = orderByDomElement ? orderByDomElement.outerHTML : ''
    const newViewQuery = [
      orderBy,
      `<Where><Eq><FieldRef Name='GtProjectPhase' /><Value Type='Text'>${state.confirmPhase.name}</Value></Eq></Where>`
    ].join('')
    try {
      await documentsViews.getById(documentsFrontpageView.Id).update({ ViewQuery: newViewQuery })
    } catch (err) {}
  }
}
