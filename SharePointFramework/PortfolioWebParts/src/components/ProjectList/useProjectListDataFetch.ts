import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import resource from 'SharedResources'
import { useEffect } from 'react'
import { IProjectsAwaitingSetup } from '../../data/types'
import { IProjectListProps, IProjectListState } from './types'

/**
 * How long the list waits, once its projects are in, for the sites that await the setup, in
 * milliseconds. The list is drawn with them, so they do not push its cards about a moment after;
 * a lookup that takes longer (a user who owns very many groups, a slow answer from Microsoft
 * Graph) must not hold the projects back, and its sites are then added when they arrive.
 */
export const AWAITING_SETUP_WAIT = 5000

/** What `withinWait` resolves when the wait ran out first. */
const WAIT_OVER = Symbol('wait over')

/** Resolves what `promise` does, or {@link WAIT_OVER} when it takes longer than `wait`. */
function withinWait<T>(promise: Promise<T>, wait: number): Promise<T | typeof WAIT_OVER> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(WAIT_OVER), wait)
    void promise.then((value) => {
      clearTimeout(timer)
      resolve(value)
    })
  })
}

/**
 * Fetch enriched projects and the portfolio insight-group visibility flag. A fetch that fails is
 * counted for usage statistics, once, by its error code. The sites that await the project setup
 * are looked up beside them, and the list is handed both at once: it waits for that lookup, at
 * most {@link AWAITING_SETUP_WAIT} after the projects are in, and takes its sites when they
 * arrive if it was later. The lookup resolves none when it fails. When it tells that the cached
 * memberships lacked a new project of the user's, the projects are fetched once more, so a
 * project whose setup has just been run is among the user's own.
 */
export function useProjectListDataFetch(
  props: IProjectListProps,
  setState: (newState: Partial<IProjectListState>) => void
) {
  const telemetry = useTelemetry()
  useEffect(() => {
    const fields = {
      primaryUserField: props.primaryUserField,
      secondaryUserField: props.secondaryUserField,
      primaryField: props.primaryField,
      secondaryField: props.secondaryField,
      includeClosed: props.showClosedProjects
    }
    const lookup: Promise<IProjectsAwaitingSetup | undefined> =
      props.awaitingSetupMaxAgeDays > 0 && props.dataAdapter.fetchProjectsAwaitingSetup
        ? props.dataAdapter
            .fetchProjectsAwaitingSetup(props.awaitingSetupMaxAgeDays, fields)
            .catch((): undefined => undefined)
        : Promise.resolve(undefined)
    // Whether the list got what the lookup found together with its projects.
    let inTime = false
    const loaded = Promise.all([
      props.dataAdapter.fetchEnrichedProjects(fields),
      props.dataAdapter.isUserInGroup(resource.Security_SiteGroup_PortfolioInsight_Title)
    ])
      .then(async ([projects, isUserInPortfolioManagerGroup]) => {
        const found = await withinWait(lookup, AWAITING_SETUP_WAIT)
        inTime = found !== WAIT_OVER
        setState({
          projects,
          isDataLoaded: true,
          isUserInPortfolioManagerGroup,
          ...(found !== WAIT_OVER && found?.projects?.length
            ? { awaitingSetup: found.projects }
            : {})
        })
        return true
      })
      .catch((error) => {
        telemetry.trackError(error)
        setState({
          projects: [],
          isDataLoaded: true,
          error: error?.message ?? String(error)
        })
        return false
      })
    void lookup.then(async (found) => {
      // After the first fetch, which would else put its older projects over these.
      if (!(await loaded)) return
      if (!inTime && found?.projects?.length) setState({ awaitingSetup: found.projects })
      if (!found?.membershipStale) return
      setState({ projects: await props.dataAdapter.fetchEnrichedProjects(fields) })
    })
  }, [])
}
