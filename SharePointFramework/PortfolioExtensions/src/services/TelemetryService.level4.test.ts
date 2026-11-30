// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. Level 4 is on in the contract, as it will be once the legal
// checks are signed: the gate in the shared library reads the switch from there. The data adapter
// hands out the test's stand-in for the hub's data service.
jest.mock('pp365-shared-library/lib/telemetry/contract', () => ({
  ...jest.requireActual('pp365-shared-library/lib/telemetry/contract'),
  TELEMETRY_DIAGNOSTICS_ENABLED: true
}))
const mockAdapter: { portalDataService: any } = { portalDataService: undefined }
jest.mock('data/SPDataAdapter', () => ({ __esModule: true, default: mockAdapter }))

import {
  attachTelemetryPortal,
  getTelemetryGate,
  startTelemetry
} from 'pp365-shared-library/lib/telemetry'
import {
  hubPage,
  hubPortal,
  ITelemetryTestBed,
  settingsMap,
  settle,
  spfxTestContext,
  telemetryTestBed
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import { ITelemetryEvent, TelemetryService } from './TelemetryService'

/**
 * Level 4 (`docs/plans/usage-logging-level-4.md`) adds nothing to the catalog's events: a hub at
 * level 4 sends the event level 3 sends, which says level 3, the highest level the catalog's
 * contract knows. Its error's message stays in the tenant at every level.
 */
const CATALOG_EVENTS_URL = 'https://assist.prosjektportalen.no/api/telemetry/catalog'

/** A failed update, with an error whose message names a site. */
const FAILED: ITelemetryEvent = {
  action: 'update',
  status: 'error',
  packageId: 'Byggprosjekt',
  packageVersion: '2.0.0',
  packageType: 'template',
  previousVersion: '1.9.0',
  ppVersion: '1.16.0',
  error: Object.assign(new Error('https://contoso.sharepoint.com/sites/hemmelig svarte 403'), {
    status: 403
  })
}

let bed: ITelemetryTestBed

beforeEach(() => {
  bed = telemetryTestBed()
  mockAdapter.portalDataService = undefined
})

afterEach(() => bed.restore())

/** The hub at this level, as the command set leaves it when it has started. */
async function hubAt(level: string): Promise<void> {
  mockAdapter.portalDataService = hubPortal(settingsMap(level))
  startTelemetry(hubPage())
  attachTelemetryPortal(mockAdapter.portalDataService)
  await settle()
}

/** The one catalog event a hub at this level sends for the event, without its random id. */
async function eventAt(level: string, event: ITelemetryEvent): Promise<Record<string, unknown>> {
  await hubAt(level)
  await TelemetryService.track(
    { context: spfxTestContext({ alias: 'TemplatePackageCatalog' }) as any },
    event
  )
  const posted = bed.fetch.mock.calls.filter(([url]) => url === CATALOG_EVENTS_URL)
  expect(posted).toHaveLength(1)
  const sent = JSON.parse(String(posted[0][1].body))
  delete sent.eventId
  return sent
}

describe('TelemetryService at level 4', () => {
  it('finds the gate open at level 4 once level 4 is on', async () => {
    await hubAt('4')
    expect(getTelemetryGate()).toEqual({ level: 4, catalog: true, reason: 'setting' })
  })

  it('sends the event level 3 sends: level 3, and the error code without its message', async () => {
    const atLevel4 = await eventAt('4', FAILED)
    bed.restore()
    bed = telemetryTestBed()
    const atLevel3 = await eventAt('3', FAILED)
    expect(atLevel4).toEqual(atLevel3)
    expect(atLevel4.level).toBe(3)
    expect(atLevel4.errorCode).toBe('permission_denied')
    expect(JSON.stringify(atLevel4)).not.toContain('hemmelig')
  })
})
