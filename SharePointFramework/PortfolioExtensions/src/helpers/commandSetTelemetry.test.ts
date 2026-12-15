import { getTelemetryGate } from 'pp365-shared-library/lib/telemetry'
import {
  hubPortal,
  ITelemetryTestBed,
  PROJECT_SITE_ID,
  settingsMap,
  settle,
  spfxTestContext,
  telemetryStore,
  telemetryTestBed
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import { startCommandSetTelemetry } from './commandSetTelemetry'

/**
 * How a list view command set starts usage statistics: the page, the hub's data service without
 * settings (so the level is read through it) and how to tell what kind of site the page is on.
 * The hub is the telemetry fixtures' stand-in.
 */
let bed: ITelemetryTestBed

/** A command set's context on the hub, or on a project of it. */
const context = (page: 'hub' | 'project' = 'hub') =>
  spfxTestContext({ page, alias: 'TemplatePackageCatalog' }) as any

beforeEach(() => {
  bed = telemetryTestBed()
})

afterEach(() => bed.restore())

describe('startCommandSetTelemetry', () => {
  it("reads the hub's level through the data service, which is given no settings", async () => {
    const portal = hubPortal(settingsMap('2'))
    startCommandSetTelemetry(context(), portal)
    // The level is not read yet: the gate is closed.
    expect(getTelemetryGate()).toMatchObject({ level: 0, reason: 'pending' })
    await settle()
    expect(getTelemetryGate()).toEqual({ level: 2, catalog: true, reason: 'setting' })
    expect(portal.getGlobalSettings).toHaveBeenCalledTimes(1)
    // A page on the hub is a hub page: nobody is asked what kind of site it is.
    expect(portal.getSiteKind).not.toHaveBeenCalled()
  })

  it.each([
    ['asks', '2', 1],
    ['does not ask', '1', 0]
  ])('%s what kind of site a page outside the hub is on at level %s', async (_, level, calls) => {
    const portal = hubPortal(settingsMap(level))
    startCommandSetTelemetry(context('project'), portal)
    await settle()
    await settle()
    expect(portal.getSiteKind).toHaveBeenCalledTimes(calls)
    if (calls) expect(portal.getSiteKind).toHaveBeenCalledWith(PROJECT_SITE_ID)
  })

  it('drops whatever goes wrong, and starts nothing on a context it cannot read', () => {
    expect(() => startCommandSetTelemetry({} as any, hubPortal())).not.toThrow()
    expect(telemetryStore()).toBeUndefined()
  })
})
