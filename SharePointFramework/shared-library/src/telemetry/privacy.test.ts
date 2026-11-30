import { GATE_MAX_AGE_MS, MIN_SEND_INTERVAL_MS } from './contract'
import { attachTelemetryPortal, flushTelemetry, getTelemetryGate } from './flush'
import { DISABLE_TELEMETRY_FLAG } from './gate'
import {
  hubPage,
  hubPortal,
  ITelemetryTestBed,
  PROJECT_SITE_ID,
  projectPage,
  settingsMap,
  settle,
  telemetryStore,
  telemetryTestBed
} from './__fixtures__/testFixtures'
import {
  queueHeartbeat,
  registerSiteTypeResolver,
  requestHeartbeat,
  setSiteType,
  startTelemetry,
  trackError,
  trackPageView,
  trackTiming,
  trackUsage
} from './track'

/**
 * Telemetry keeps its state in memory only. Storing anything in the browser that is not strictly
 * necessary needs each user's consent, which a setting an administrator made cannot give, so the
 * module writes to no cookie and no storage, and reads one thing: the tester's flag.
 */
describe('telemetry and the browser', () => {
  let bed: ITelemetryTestBed
  const scope = globalThis as any

  beforeEach(() => {
    bed = telemetryTestBed()
    scope.indexedDB = { open: jest.fn(), deleteDatabase: jest.fn() }
    scope.caches = { open: jest.fn(), delete: jest.fn() }
  })

  afterEach(() => {
    delete scope.indexedDB
    delete scope.caches
    bed.restore()
  })

  /** A session at level 3 that uses every part of the module, and sends several times. */
  async function useEverything(): Promise<void> {
    startTelemetry(hubPage({ canManageHub: true }))
    const portal = hubPortal(settingsMap('3'))
    attachTelemetryPortal(portal)
    attachTelemetryPortal(hubPortal(), settingsMap('3'))
    await settle()
    // The Footer: the page view, and the heartbeat, which is read through the anchor and sent.
    trackPageView('Footer')
    trackPageView('Footer')
    requestHeartbeat('nb-NO')
    queueHeartbeat({ channel: 'main', hubLanguage: 'nb-NO', projects: 4 })
    await settle()
    expect(portal.getUsageSnapshot).toHaveBeenCalledTimes(1)
    trackUsage('Footer', 'help.opened')
    trackError('Footer', { status: 404 })
    trackTiming('PortfolioOverviewWebPart', 'init', 900)
    bed.advance(MIN_SEND_INTERVAL_MS)
    bed.hide()
    bed.show()

    startTelemetry(projectPage())
    registerSiteTypeResolver(PROJECT_SITE_ID, () => Promise.resolve('project'))
    setSiteType(PROJECT_SITE_ID, 'project')
    trackUsage('ProjectStatusWebPart', 'loaded')
    await settle()
    flushTelemetry({ urgent: true })

    // A decision that has grown old is read again, also by a sender that only asks the gate.
    bed.advance(GATE_MAX_AGE_MS + 1)
    getTelemetryGate()
    trackUsage('ProjectStatusWebPart', 'statusReport.created')
    await settle()
    bed.leave()
    expect(portal.getGlobalSettings).toHaveBeenCalledTimes(2)
    expect(bed.fetch).toHaveBeenCalledTimes(4)
  }

  it('writes to no storage, cookie, database or cache while it starts, counts and sends', async () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem')
    const removeItem = jest.spyOn(Storage.prototype, 'removeItem')
    const clear = jest.spyOn(Storage.prototype, 'clear')
    const cookie = jest.spyOn(Document.prototype, 'cookie', 'set')

    await useEverything()

    expect(setItem).not.toHaveBeenCalled()
    expect(removeItem).not.toHaveBeenCalled()
    expect(clear).not.toHaveBeenCalled()
    expect(cookie).not.toHaveBeenCalled()
    expect(scope.indexedDB.open).not.toHaveBeenCalled()
    expect(scope.indexedDB.deleteDatabase).not.toHaveBeenCalled()
    expect(scope.caches.open).not.toHaveBeenCalled()
    expect(scope.caches.delete).not.toHaveBeenCalled()
    expect(window.localStorage).toHaveLength(0)
    expect(window.sessionStorage).toHaveLength(0)
    expect(document.cookie).toBe('')
  })

  it("reads one thing from storage: the tester's flag in session storage", async () => {
    const getItem = jest.spyOn(Storage.prototype, 'getItem')
    const key = jest.spyOn(Storage.prototype, 'key')
    const cookie = jest.spyOn(Document.prototype, 'cookie', 'get')

    await useEverything()

    expect(getItem.mock.calls.length).toBeGreaterThan(0)
    getItem.mock.calls.forEach((call, index) => {
      expect(call).toEqual([DISABLE_TELEMETRY_FLAG])
      expect(getItem.mock.contexts[index]).toBe(window.sessionStorage)
    })
    expect(key).not.toHaveBeenCalled()
    expect(cookie).not.toHaveBeenCalled()
  })

  it('sends no cookie, no referrer and no header of its own with a batch', async () => {
    await useEverything()
    bed.fetch.mock.calls.forEach(([, options]) => {
      expect(options.credentials).toBe('omit')
      expect(options.referrerPolicy).toBe('no-referrer')
      expect(options.headers).toEqual({ 'content-type': 'text/plain;charset=UTF-8' })
    })
  })
})

/**
 * Level 4 sends an error's text and a coarse description of the browser. Below it, and at `4`
 * while level 4 is off in the release, nothing of that is read, and no batch carries a report or
 * the page load's id (`docs/plans/usage-logging-level-4.md`).
 */
describe('telemetry and the text of an error', () => {
  let bed: ITelemetryTestBed

  beforeEach(() => {
    bed = telemetryTestBed()
  })

  afterEach(() => bed.restore())

  /** An error that notes each time its message or stack is read. */
  function watchedError(reads: string[]): object {
    const error: Record<string, unknown> = { status: 403 }
    ;['message', 'stack'].forEach((key) =>
      Object.defineProperty(error, key, {
        enumerable: true,
        get: () => {
          reads.push(key)
          return key
        }
      })
    )
    return error
  }

  it.each(['1', '2', '3', '4'])(
    'reads no message, stack, log or browser fact at %s, and sends no report',
    async (level) => {
      const reads: string[] = []
      // Named to the test bed first, which removes it again, then watched.
      bed.setNavigator('userAgent', undefined)
      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        get: () => {
          reads.push('userAgent')
          return 'Mozilla/5.0'
        }
      })
      const log: string[] = []
      Object.defineProperty(log, '0', {
        enumerable: true,
        get: () => {
          reads.push('log')
          return 'linje'
        }
      })
      startTelemetry(
        projectPage({
          webUrl: 'https://contoso.sharepoint.com/sites/frisbee',
          facts: { role: 'member', uiLang: 'nb-NO', siteLang: 'nb-NO', shell: 'browser' }
        })
      )
      setSiteType(PROJECT_SITE_ID, 'project')
      // An error before the decision, and errors after it, with what a caller passes beside them.
      expect(trackError('ProjectStatusWebPart', watchedError(reads))).toBeUndefined()
      attachTelemetryPortal(hubPortal(), settingsMap(level))
      trackUsage('ProjectStatusWebPart', 'loaded')
      expect(trackError('ProjectStatusWebPart', watchedError(reads))).toBeUndefined()
      expect(
        trackError('ProjectSetup', 'provisioning_failed', {
          error: watchedError(reads),
          componentStack: '\n    at ProjectSetupDialog',
          log
        })
      ).toBeUndefined()
      await settle()
      flushTelemetry({ urgent: true })

      expect(reads).toEqual([])
      bed.batches().forEach((batch) => {
        expect(batch).not.toHaveProperty('pageId')
        expect(batch).not.toHaveProperty('reports')
      })
      expect(telemetryStore()).toEqual(
        expect.objectContaining({ crumbs: [], caughtErrors: [], reports: {}, reportedErrors: {} })
      )
      expect(telemetryStore().pageId).toBeUndefined()
    }
  )
})
