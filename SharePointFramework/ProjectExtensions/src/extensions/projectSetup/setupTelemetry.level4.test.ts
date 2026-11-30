// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. Level 4 is on in the contract, as it will be once the legal
// checks are signed.
jest.mock('pp365-shared-library/lib/telemetry/contract', () => ({
  ...jest.requireActual('pp365-shared-library/lib/telemetry/contract'),
  TELEMETRY_DIAGNOSTICS_ENABLED: true
}))

import {
  attachTelemetryPortal,
  flushTelemetry,
  ITelemetryBatch,
  startTelemetry
} from 'pp365-shared-library/lib/telemetry'
import {
  hubPortal,
  ITelemetryTestBed,
  projectPage,
  settingsMap,
  telemetryTestBed
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import { ProjectSetupError } from './ProjectSetupError'
import { setupLogOf, trackSetupCheckFailure, trackSetupStopped } from './setupTelemetry'

/**
 * A failed setup at level 4 (`docs/plans/usage-logging-level-4.md`): its report carries the
 * failure and the tasks' warnings and errors, and the dialog gets the report's reference.
 */
let bed: ITelemetryTestBed

beforeEach(() => {
  bed = telemetryTestBed()
  startTelemetry(projectPage())
  attachTelemetryPortal(hubPortal(), settingsMap('4'))
})

afterEach(() => bed.restore())

/** The reports sent so far. */
function sentReports(): ITelemetryBatch['reports'] {
  return bed
    .batches()
    .reduce<ITelemetryBatch['reports']>((reports, batch) => reports.concat(batch.reports ?? []), [])
}

describe('a failed setup at level 4', () => {
  it("sends the failure with the tasks' warnings and errors, and gives its reference", () => {
    const at = new Date(2026, 11, 1)
    const log = setupLogOf([
      { name: 'PreTask', entries: [{ timestamp: at, message: 'Forberedte', level: 'info' }] },
      {
        name: 'ApplyTemplate',
        entries: [
          { timestamp: at, message: 'Feltet GtProjectPhase finnes ikke', level: 'warning' },
          { timestamp: at, message: 'Listen Usikkerhet ble ikke laget', level: 'error' }
        ]
      }
    ])
    const reference = trackSetupStopped(false, new Error('Malen kunne ikke brukes'), log)
    expect(reference).toMatch(/^[0-9a-f]{8}$/)
    flushTelemetry({ urgent: true })

    const [report] = sentReports()
    expect(report).toEqual(
      expect.objectContaining({
        c: 'ProjectSetup',
        code: 'provisioning_failed',
        log: [
          'warning: ApplyTemplate: Feltet GtProjectPhase finnes ikke',
          'error: ApplyTemplate: Listen Usikkerhet ble ikke laget'
        ]
      })
    )
    expect(report.error).toEqual(
      expect.objectContaining({ name: 'Error', message: 'Malen kunne ikke brukes' })
    )
  })

  it('gives a reference for a failed read before the setup, and none for a closed wizard or its own checks', () => {
    expect(trackSetupStopped(true, new Error('Lukket'))).toBeUndefined()
    expect(
      trackSetupCheckFailure(new ProjectSetupError('NoHubConnection', 'Ingen hub', '', 'warning'))
    ).toBeUndefined()
    expect(
      trackSetupCheckFailure(Object.assign(new Error('Forbidden'), { statusCode: 403 }))
    ).toMatch(/^[0-9a-f]{8}$/)
  })
})
