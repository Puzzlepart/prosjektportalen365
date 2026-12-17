import type { IWeb } from '@pnp/sp/webs'
import resource from 'SharedResources'
import { getTermStore } from '../taxonomy/termStore'
import { DefaultCaching } from './cache'
import { buildPhaseAppearances, IPhaseTermSet, PhaseAppearances } from './phaseAppearances'

/** The product's phase term set, «Fase»: the one a template that names none is set up with. */
export const DEFAULT_PHASE_TERM_SET_ID = 'abcfc9d9-a263-4abb-8234-be973c46258a'

/** One read of the term sets per hub and page: the web parts of a page ask for the same. */
const pending = new Map<string, Promise<PhaseAppearances>>()

/**
 * The ids of the installation's phase term sets: «Fase», then those its template options name
 * (`GtProjectPhaseTermId`), each once. A hub whose template options cannot be read has «Fase».
 *
 * @param hubWeb The hub's web
 */
async function fetchPhaseTermSetIds(hubWeb: IWeb): Promise<string[]> {
  const ids = [DEFAULT_PHASE_TERM_SET_ID]
  try {
    const templates: { GtProjectPhaseTermId?: string }[] = await hubWeb.lists
      .getByTitle(resource.Lists_TemplateOptions_Title)
      .items.select('GtProjectPhaseTermId')
      .top(500)
      .using(DefaultCaching)()
    for (const template of templates) {
      const id = (template.GtProjectPhaseTermId ?? '').trim().toLowerCase()
      if (id && !ids.includes(id)) ids.push(id)
    }
  } catch {
    // Without the template options the default term set is all there is to go by.
  }
  return ids
}

/**
 * Reads the installation's phase term sets. Each is one request that the browser keeps for an
 * hour, as the phase selector's read of a project's term set is. A term set that cannot be read
 * (deleted, or an id typed wrong on a template option) is left out.
 *
 * @param hubWeb The hub's web
 */
export async function fetchPhaseTermSets(hubWeb: IWeb): Promise<IPhaseTermSet[]> {
  const termSetIds = await fetchPhaseTermSetIds(hubWeb)
  const termStore = getTermStore(hubWeb)
  const read = await Promise.allSettled(
    termSetIds.map((termSetId) =>
      termStore.sets
        .getById(termSetId)
        .terms.select('*', 'localProperties')
        .using(DefaultCaching)
        .all()
    )
  )
  const termSets: IPhaseTermSet[] = []
  read.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      termSets.push({ termSetId: termSetIds[index], terms: result.value })
    }
  })
  return termSets
}

/**
 * The steps of the installation's phase term sets, by name: what the portfolio needs to show a
 * project's phase text by the step's letter, and to tell a decision point from a phase. Read once
 * per hub and page; a read that fails is tried again by the next caller.
 *
 * @param hubWeb The hub's web
 */
export function fetchPhaseAppearances(hubWeb: IWeb): Promise<PhaseAppearances> {
  const key = hubWeb.toUrl()
  if (!pending.has(key)) {
    const reading = fetchPhaseTermSets(hubWeb).then(buildPhaseAppearances)
    // A failed read is forgotten, so the next caller reads again; its own caller sees the error.
    void reading.catch(() => pending.delete(key))
    pending.set(key, reading)
  }
  return pending.get(key)
}
