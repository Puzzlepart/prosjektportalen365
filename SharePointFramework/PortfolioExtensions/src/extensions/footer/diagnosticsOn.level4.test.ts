// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. Level 4 is on in the contract, as it will be once the legal
// checks are signed: the gate in the shared library reads the switch from there.
jest.mock('pp365-shared-library/lib/telemetry/contract', () => ({
  ...jest.requireActual('pp365-shared-library/lib/telemetry/contract'),
  TELEMETRY_DIAGNOSTICS_ENABLED: true
}))

import { attachTelemetryPortal, startTelemetry } from 'pp365-shared-library/lib/telemetry'
import {
  hubPage,
  hubPortal,
  ITelemetryTestBed,
  settingsMap,
  telemetryTestBed
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import { isDiagnosticsOn } from './diagnosticsOn'

/**
 * Whether the footer tells its site administrators that diagnostics are on: only while the gate
 * answers level 4 (`docs/plans/usage-logging-level-4.md`, N7).
 */
let bed: ITelemetryTestBed

beforeEach(() => {
  bed = telemetryTestBed()
  startTelemetry(hubPage())
})

afterEach(() => bed.restore())

describe('isDiagnosticsOn', () => {
  it.each([
    ['4', true],
    ['3', false],
    ['0', false],
    ['5', false]
  ])('answers the level %s with %s', (level, on) => {
    attachTelemetryPortal(hubPortal(), settingsMap(level))
    expect(isDiagnosticsOn()).toBe(on)
  })

  it('is off while the gate is pending', () => {
    expect(isDiagnosticsOn()).toBe(false)
  })
})
