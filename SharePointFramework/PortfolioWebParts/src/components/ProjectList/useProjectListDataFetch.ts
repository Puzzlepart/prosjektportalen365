import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import resource from 'SharedResources'
import { useEffect } from 'react'
import { IProjectListProps, IProjectListState } from './types'

/**
 * Fetch enriched projects and the portfolio insight-group visibility flag. A fetch that fails is
 * counted for usage statistics, once, by its error code. The sites that await the project setup
 * are looked up beside them and handed over when they arrive, so the projects never wait for
 * them; that lookup resolves none when it fails. When it tells that the cached memberships
 * lacked a new project of the user's, the projects are fetched once more, so a project whose
 * setup has just been run is among the user's own.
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
    const lookup =
      props.awaitingSetupMaxAgeDays > 0 && props.dataAdapter.fetchProjectsAwaitingSetup
        ? props.dataAdapter.fetchProjectsAwaitingSetup(props.awaitingSetupMaxAgeDays, fields)
        : undefined
    const loaded = Promise.all([
      props.dataAdapter.fetchEnrichedProjects(fields),
      props.dataAdapter.isUserInGroup(resource.Security_SiteGroup_PortfolioInsight_Title)
    ])
      .then(([projects, isUserInPortfolioManagerGroup]) => {
        setState({
          projects,
          isDataLoaded: true,
          isUserInPortfolioManagerGroup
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
    void lookup
      ?.then(async (found) => {
        if (found?.projects?.length) setState({ awaitingSetup: found.projects })
        // After the first fetch, which would else put its older projects over these.
        if (!found?.membershipStale || !(await loaded)) return
        setState({ projects: await props.dataAdapter.fetchEnrichedProjects(fields) })
      })
      .catch((): void => undefined)
  }, [])
}
