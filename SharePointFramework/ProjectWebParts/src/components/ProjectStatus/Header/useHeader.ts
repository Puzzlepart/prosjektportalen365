import { useProjectStatusContext } from '../context'
import strings from 'ProjectWebPartsStrings'
import SPDataAdapter from '../../../data'
import { getScopeLabel, parseSubProjects } from '../parseSubProjects'

/**
 * Resolves the status report title and description for the selected report series, and whether
 * the project is shielded (settled before the web part renders; not when the check failed).
 */
export function useHeader() {
  const context = useProjectStatusContext()
  const scopeLabel = getScopeLabel(
    parseSubProjects(context.props.subProjects),
    context.state.selectedScope
  )
  const title = scopeLabel
    ? `${strings.ProjectInformationStatusReportHeaderText} – ${scopeLabel}`
    : strings.ProjectInformationStatusReportHeaderText
  const description = context.state?.reportStatus
  const isShieldedProject = SPDataAdapter.portalDataService?.shieldedProjectState === 'shielded'
  return { title, description, isShieldedProject }
}
