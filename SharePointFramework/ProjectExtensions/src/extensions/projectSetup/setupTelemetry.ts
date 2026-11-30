import {
  errorCodeFrom,
  setupOutcomeEvent,
  siteTypeFromTemplate,
  TelemetryResolvedSiteType,
  TelemetryVariant,
  trackError,
  trackUsage
} from 'pp365-shared-library/lib/telemetry'
import { ITaskProgress } from '../../components/ProgressDialog/types'
import { isProjectSetupError } from './ProjectSetupError'

/**
 * What the setup counts for usage statistics where the count depends on a condition. The
 * customizer calls these in a straight line, as it calls the shared library, and gains no branch.
 * Like every tracking call they are synchronous and never throw.
 */

/**
 * The kind of site a completed setup leaves behind. The setup writes the selected template's
 * flags to the site's properties, and makes the site a parent project itself when it was run for
 * that (the `parent` variant): the hub's template for a parent project carries no flag of its own.
 *
 * @param template The selected template's flags
 * @param variant The variant of `setup.completed` (`setupVariantFrom`)
 */
export function siteTypeAfterSetup(
  template: { isProgram?: boolean; isParentProject?: boolean } | undefined,
  variant: TelemetryVariant<'setup.completed'>
): TelemetryResolvedSiteType {
  return siteTypeFromTemplate({
    isProgram: template?.isProgram,
    isParentProject: variant === 'parent' || template?.isParentProject
  })
}

/**
 * Counts a setup that stopped before it completed, from the one catch both ways end in. A wizard
 * the user closed is `setup.aborted`, and nothing else. Anything else is `setup.failed` and one
 * error: under the failure's own code and HTTP status when it, or the error it was made from,
 * has one to tell (denied, not found, throttled, a server error, a timeout), and as
 * `provisioning_failed` when it tells nothing. At level 4 the failure goes into a report with
 * the tasks' warnings and errors, and the report's reference comes back for the dialog.
 *
 * @param aborted Whether the user closed the wizard
 * @param error What the setup's catch caught
 * @param log The tasks' warnings and errors, oldest first (`setupLogOf`)
 * @returns The reference code of the failure's report, or `undefined`
 */
export function trackSetupStopped(
  aborted: boolean,
  error: unknown,
  log?: ISetupLogLine[]
): string | undefined {
  trackUsage('ProjectSetup', setupOutcomeEvent(aborted))
  if (aborted) return undefined
  const errorOrCode = errorCodeFrom(error) === 'unknown' ? 'provisioning_failed' : error
  return trackError('ProjectSetup', errorOrCode, { error, log })
}

/**
 * Counts a failure of what the customizer reads before the setup starts (the site, the hub, the
 * group's members), which it shows in its error dialog. The answers of its own checks (not a site
 * admin, no hub, set up already) are `ProjectSetupError`s: no failure, and not counted.
 *
 * @param error What the customizer's `onInit` caught
 * @returns The reference code of the failure's report (level 4), or `undefined`
 */
export function trackSetupCheckFailure(error: unknown): string | undefined {
  if (isProjectSetupError(error)) return undefined
  return trackError('ProjectSetup', error)
}

/** A warning or an error of the setup, as a report's log carries it. */
export interface ISetupLogLine {
  message: string
  level: 'warning' | 'error'
}

/**
 * The tasks' warnings and errors, oldest first, each named by its task, for the report of a
 * failed setup (level 4). What the provisioning engine logged reaches the tasks' entries through
 * `captureEngineLog`. Informational entries are left out.
 *
 * @param tasks The setup's tasks with their entries
 */
export function setupLogOf(tasks: Array<Pick<ITaskProgress, 'name' | 'entries'>>): ISetupLogLine[] {
  const lines: ISetupLogLine[] = []
  ;(tasks ?? []).forEach(({ name, entries }) =>
    (entries ?? []).forEach(({ message, level }) => {
      if (level === 'warning' || level === 'error') {
        lines.push({ message: `${name}: ${message}`, level })
      }
    })
  )
  return lines
}
