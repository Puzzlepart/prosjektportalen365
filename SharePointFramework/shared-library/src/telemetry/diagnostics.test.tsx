// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. Level 4 is on in the contract, as it will be once the legal
// checks are signed.
jest.mock('./contract', () => ({
  ...jest.requireActual('./contract'),
  TELEMETRY_DIAGNOSTICS_ENABLED: true
}))

import { renderHook } from '@testing-library/react'
import React, { FC, PropsWithChildren } from 'react'
import { OSLO_TIME_ZONE } from '../util/testFixtures'
import {
  ITelemetryBatch,
  ITelemetryReport,
  MAX_BATCH_BYTES,
  MAX_REPORT_ENTRIES,
  MAX_REPORT_ITEMS,
  MAX_REPORT_LENGTHS,
  TELEMETRY_REPORTS_DROPPED_STATUS
} from './contract'
import {
  pageKindOf,
  roleOf,
  sanitizePageFacts,
  shrinkTelemetryReport,
  telemetryPageFactsFrom
} from './diagnostics'
import { attachTelemetryPortal, flushTelemetry, flushTelemetryNow } from './flush'
import { ITelemetryPageFacts } from './store'
import { TelemetryProvider, useTelemetry } from './TelemetryContext'
import {
  setSiteType,
  startTelemetry,
  telemetryInitFromContext,
  telemetryReferenceOf,
  trackError,
  trackUsage
} from './track'
import { useTelemetryReference } from './useTelemetryReference'
import { utf8ByteLength } from './validate'
import { expectTelemetryReport, readTelemetryFixture } from './__fixtures__/reportFixtures'
import {
  HOST,
  hubPortal,
  ITelemetryTestBed,
  PROJECT_SITE_ID,
  PROJECT_URL,
  projectPage,
  settingsMap,
  settle,
  spfxTestContext,
  START_TIME,
  telemetryStore,
  telemetryTestBed
} from './__fixtures__/testFixtures'

/** The golden batch of level 4, which Assist keeps a byte-identical copy of, and its report. */
const fixture = readTelemetryFixture<ITelemetryBatch>('usage-batch-v1-level4.json')
const golden = fixture.reports[0]

/** The time of the golden report's error. */
const ERROR_AT = Date.UTC(2026, 11, 1, 9, 15, 42)

/** The project site of the golden report, and its status page. */
const WEB_URL = 'https://contoso.sharepoint.com/sites/nytt-bygg'
const STATUS_PAGE = '/sites/nytt-bygg/SitePages/Prosjektstatus.aspx'

/** Edge 131 on Windows. */
const EDGE_ON_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) ' +
  'Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'

/** A member on a Norwegian site in Oslo's time zone, in the browser. */
const FACTS: ITelemetryPageFacts = {
  role: 'member',
  uiLang: 'nb-NO',
  siteLang: 'nb-NO',
  siteTimeZone: OSLO_TIME_ZONE,
  shell: 'browser'
}

/** The window's width as jsdom gives it, put back after each test. */
const innerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth')

let bed: ITelemetryTestBed

beforeEach(() => {
  bed = telemetryTestBed()
  // Ids whose first eight characters differ, as the reference codes cut from them must.
  let uuids = 0
  bed.stubCrypto({
    randomUUID: () => `${String(++uuids).padStart(8, '0')}-0000-4000-8000-000000000000`
  })
})

afterEach(() => {
  if (innerWidth) Object.defineProperty(window, 'innerWidth', innerWidth)
  else delete (window as any).innerWidth
  bed.restore()
})

/** The digest whose first 16 hex characters are the given hash. */
function digestOf(hash: string): number[] {
  const bytes: number[] = []
  for (let index = 0; index < 32; index++) {
    bytes.push(parseInt(hash.substring(index * 2, index * 2 + 2) || '0', 16))
  }
  return bytes
}

/** Starts telemetry on the golden report's project page, at the level, with its type known. */
function startOnProject(level: string, overrides: Parameters<typeof projectPage>[0] = {}): void {
  startTelemetry(projectPage({ appVersion: '1.16.0', webUrl: WEB_URL, facts: FACTS, ...overrides }))
  setSiteType(PROJECT_SITE_ID, 'project')
  if (level) attachTelemetryPortal(hubPortal(), settingsMap(level))
}

/** The reports sent so far, in the order they were sent. */
function sentReports(): ITelemetryReport[] {
  return bed
    .batches()
    .reduce<ITelemetryReport[]>((reports, batch) => reports.concat(batch.reports ?? []), [])
}

/** SharePoint's refusal of a request, as PnPjs' `HttpRequestError` carries it. */
function refusal(status: number, url: string, extra: Record<string, unknown> = {}): Error {
  const response = {
    status,
    url,
    headers: { get: (name: string) => (name === 'sprequestguid' ? golden.sp.requestId : null) }
  }
  return Object.assign(new Error(`Error making HttpClient request in queryable [${status}]`), {
    name: 'HttpRequestError',
    status,
    response,
    ...extra
  })
}

/** The golden report's error: the web part's own error, made from SharePoint's refusal. */
function goldenError(): Error {
  const [cause] = golden.error.causes
  const url =
    "https://contoso.sharepoint.com/sites/prosjektportalen/_api/web/lists/getByTitle('Prosjektstatus')" +
    '/items?$select=Id,Title'
  return Object.assign(new Error(golden.error.message), {
    stack: golden.error.stack,
    cause: refusal(403, url, { message: cause.message, stack: cause.stack, method: 'post' })
  })
}

/** An error that notes each time its message or stack is read. */
function watchedError(reads: string[], status?: number): object {
  const error: Record<string, unknown> = {}
  ;['message', 'stack'].forEach((key) =>
    Object.defineProperty(error, key, {
      enumerable: true,
      get: () => {
        reads.push(key)
        return `The ${key} of the error`
      }
    })
  )
  if (status) error.status = status
  return error
}

describe('the batch of level 4', () => {
  it('is the golden fixture, field for field and in the same order', async () => {
    const ids = [fixture.pageId, golden.id, fixture.batchId]
    bed.stubCrypto({ randomUUID: () => ids.shift(), digest: () => digestOf(fixture.sites[0].h) })
    bed.setNavigator('userAgent', EDGE_ON_WINDOWS)
    jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(-60)
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 })
    bed.advance(ERROR_AT - 700000 - START_TIME)

    // A member opens the project's status page and edits the report, which SharePoint refuses.
    startOnProject('4')
    bed.navigate(STATUS_PAGE)
    // A view more than ten minutes before the error is counted, and is no breadcrumb.
    trackUsage('Footer', 'page.viewed')
    bed.advance(700000 - 48200)
    trackUsage('Footer', 'page.viewed')
    bed.advance(300)
    trackUsage('ProjectStatusWebPart', 'loaded')
    bed.advance(47900 - 12500)
    trackUsage('ProjectStatusWebPart', 'statusReport.edited')
    bed.advance(12500)
    expect(trackError('ProjectStatusWebPart', goldenError())).toBe(golden.id.slice(0, 8))
    await settle()
    flushTelemetry({ urgent: true })

    expect(bed.fetch).toHaveBeenCalledTimes(1)
    const body = bed.fetch.mock.calls[0][1].body as string
    expect(JSON.parse(body)).toEqual(fixture)
    expect(body).toBe(JSON.stringify(fixture))
  })

  it('splits reports that do not fit together, and shortens one too large for a batch', () => {
    startOnProject('4')
    const lines = (line: string, count: number): string => new Array(count + 1).join(line)
    // An error made from three others, each message 1,000 characters of two-letter words.
    const errorOf = (letter: string): Error => {
      let error: Error = Object.assign(new Error(lines(`${letter} `, 499) + '#0'), {
        stack: lines('at a (b.js:1:1)\n', 100)
      })
      for (let depth = 1; depth <= 3; depth++) {
        error = Object.assign(new Error(lines(`${letter} `, 499) + `#${depth}`), {
          stack: lines('at c (d.js:2:2)\n', 100),
          cause: error
        })
      }
      return error
    }
    // Some 21,000 bytes with the log and the component stack: the causes' stacks and the log go.
    trackError('ProjectSetup', 'provisioning_failed', {
      error: errorOf('Ø'),
      componentStack: lines('\n    at Component', 120),
      log: new Array(40).fill(lines('linje ', 40))
    })
    // Some 11,000 bytes: it fits a batch of its own, as it is, but not beside the first.
    trackError('ProjectSetup', 'provisioning_failed', { error: errorOf('F') })
    flushTelemetryNow()

    const batches = bed.batches()
    expect(batches).toHaveLength(2)
    expect(batches[0].pageId).toBeDefined()
    batches.forEach((batch) =>
      expect(utf8ByteLength(JSON.stringify(batch))).toBeLessThanOrEqual(MAX_BATCH_BYTES)
    )
    const [first, second] = sentReports()
    // The first lost the causes' stacks and the log, and kept the rest.
    expect(first.error.causes).toHaveLength(MAX_REPORT_ITEMS.causes)
    first.error.causes.forEach((cause) => expect(cause).not.toHaveProperty('stack'))
    expect(first).not.toHaveProperty('log')
    expect(first.error.stack).toBeDefined()
    expect(first.error.componentStack).toBeDefined()
    expect(second.error.causes[0]).toHaveProperty('stack')
    sentReports().forEach((sent) => expectTelemetryReport(sent, HOST))
    expect(batches.map((batch) => batch.pageId)).toEqual([batches[0].pageId, batches[0].pageId])
  })
})

describe('a report', () => {
  it('describes an error once per page load, and counts its repeats until it is sent', () => {
    startOnProject('4')
    const forbidden = (): Error => refusal(403, `${WEB_URL}/_api/web`)
    const reference = trackError('ProjectStatusWebPart', forbidden())
    expect(reference).toMatch(/^[0-9a-f]{8}$/)
    expect(trackError('ProjectStatusWebPart', forbidden())).toBe(reference)
    flushTelemetryNow()
    expect(sentReports()).toEqual([expect.objectContaining({ n: 2, http: 403 })])

    // After it is sent, a repeat has the same reference, is counted, and makes no new report.
    expect(trackError('ProjectStatusWebPart', forbidden())).toBe(reference)
    flushTelemetryNow()
    expect(sentReports()).toHaveLength(1)
    expect(bed.batches()[1]).toEqual(
      expect.objectContaining({
        errors: [{ c: 'ProjectStatusWebPart', code: 'permission_denied', http: 403, n: 1 }]
      })
    )
    expect(bed.batches()[1]).not.toHaveProperty('pageId')
  })

  it('is made for at most ten errors in a page load', () => {
    startOnProject('4')
    const references: string[] = []
    for (let index = 0; index < 12; index++) {
      references.push(trackError('ProjectStatusWebPart', new Error(`Feil nummer ${index}`)))
    }
    expect(references.slice(0, MAX_REPORT_ENTRIES).every((reference) => !!reference)).toBe(true)
    expect(references.slice(MAX_REPORT_ENTRIES)).toEqual([undefined, undefined])
    flushTelemetryNow()
    expect(sentReports()).toHaveLength(MAX_REPORT_ENTRIES)
    expect(bed.batches()[0].errors).toEqual([{ c: 'ProjectStatusWebPart', code: 'unknown', n: 12 }])
  })

  it('keeps an error caught before the decision unread, and reads it at level 4', () => {
    startOnProject('')
    const reads: string[] = []
    expect(trackError('ProjectStatusWebPart', watchedError(reads, 404))).toBeUndefined()
    expect(reads).toEqual([])
    attachTelemetryPortal(hubPortal(), settingsMap('4'))
    expect(reads).toEqual(expect.arrayContaining(['message', 'stack']))
    flushTelemetryNow()
    const [report] = sentReports()
    expect(report).toEqual(
      expect.objectContaining({
        code: 'not_found',
        http: 404,
        error: {
          name: 'Error',
          message: 'The message of the error',
          stack: 'The stack of the error'
        }
      })
    )
  })

  it('drops an error caught before the decision unread when the level is below 4', () => {
    startOnProject('')
    const reads: string[] = []
    trackError('ProjectStatusWebPart', watchedError(reads, 500))
    attachTelemetryPortal(hubPortal(), settingsMap('3'))
    flushTelemetryNow()
    expect(reads).toEqual([])
    expect(bed.batches()).toHaveLength(1)
    expect(bed.batches()[0]).not.toHaveProperty('reports')
    expect(bed.batches()[0]).not.toHaveProperty('pageId')
    expect(bed.batches()[0].errors).toEqual([
      { c: 'ProjectStatusWebPart', code: 'server_error', http: 500, n: 1 }
    ])
  })

  it('reads nothing below level 4, where it is on in the release', () => {
    const reads: string[] = []
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      get: () => {
        reads.push('userAgent')
        return EDGE_ON_WINDOWS
      }
    })
    try {
      startOnProject('3')
      trackUsage('ProjectStatusWebPart', 'loaded')
      const log: string[] = []
      Object.defineProperty(log, '0', {
        enumerable: true,
        get: () => {
          reads.push('log')
          return 'linje'
        }
      })
      expect(trackError('ProjectStatusWebPart', watchedError(reads, 403))).toBeUndefined()
      trackError('ProjectSetup', 'provisioning_failed', { error: watchedError(reads), log })
      flushTelemetryNow()
      expect(reads).toEqual([])
      expect(bed.batches()[0]).not.toHaveProperty('reports')
      expect(telemetryStore()).toEqual(
        expect.objectContaining({ crumbs: [], caughtErrors: [], reports: {}, reportedErrors: {} })
      )
      expect(telemetryStore().pageId).toBeUndefined()
    } finally {
      delete (navigator as any).userAgent
    }
  })

  it('is dropped when the level is lowered below 4 before it is sent', () => {
    startOnProject('4')
    expect(trackError('ProjectStatusWebPart', new Error('Feil'))).toBeDefined()
    attachTelemetryPortal(hubPortal(), settingsMap('3'))
    flushTelemetryNow()
    expect(sentReports()).toEqual([])
    expect(bed.batches()[0].errors).toHaveLength(1)
  })

  it('is made from a code, with the error, component stack and log the caller passes', () => {
    startOnProject('4')
    trackError('ProjectStatusWebPart', 'render_failed', {
      error: new TypeError("Cannot read properties of undefined (reading 'Title')"),
      componentStack: '\n    at StatusReport\n    at ProjectStatus'
    })
    trackError('Footer', 'render_failed')
    trackError('ProjectSetup', 'provisioning_failed', {
      log: [
        { message: 'Feltet GtProjectPhase finnes ikke', level: 'warning' },
        'Malen ble ikke brukt',
        { message: 'Uten nivå' },
        { level: 'error' },
        42
      ]
    })
    trackError('ProjectStatusWebPart', 'unknown', { log: ['Bare for oppsettet'] })
    trackError('ProjectStatusWebPart', 'Noe gikk galt')
    flushTelemetryNow()

    const [rendered, footer, setup, logless, text] = sentReports()
    expect(rendered.error).toEqual({
      name: 'TypeError',
      message: "Cannot read properties of undefined (reading 'Title')",
      stack: expect.stringContaining('TypeError'),
      componentStack: '\n    at StatusReport\n    at ProjectStatus'
    })
    expect(footer.error).toEqual({ name: 'Error', message: 'render_failed' })
    expect(setup.log).toEqual([
      'warning: Feltet GtProjectPhase finnes ikke',
      'Malen ble ikke brukt',
      'Uten nivå'
    ])
    expect(logless).not.toHaveProperty('log')
    expect(text.error).toEqual({ name: 'Error', message: 'Noe gikk galt' })
    sentReports().forEach((report) => expectTelemetryReport(report, HOST))
  })

  it('scrubs and cuts every text, and follows at most three causes', () => {
    startOnProject('4')
    const token = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.c2lnbmF0dXJlLXZhbHVl'
    const words = new Array(400).join('ord ')
    trackError(
      'ProjectStatusWebPart',
      Object.assign(new Error(`Bearer ${token} for ola.nordmann@contoso.no: ${words}`), {
        stack: new Array(400).join('at f (https://contoso.sharepoint.com/a.js:1:1)\n')
      })
    )
    let chain: Error = new Error('Innerst')
    ;['Indre', 'Ytre', 'Ytterst', 'Ytterst av alle'].forEach((message) => {
      chain = Object.assign(new Error(message), { cause: chain })
    })
    trackError('ProjectStatusWebPart', chain)
    const ring = Object.assign(new Error('Ring'), { cause: undefined as unknown })
    ring.cause = ring
    trackError('ProjectStatusWebPart', ring)
    flushTelemetryNow()

    const [scrubbed, deep, looped] = sentReports()
    expect(scrubbed.error.message).toMatch(/^Bearer \[token\] for \[email\]: ord ord/)
    expect(scrubbed.error.message.length).toBeLessThanOrEqual(MAX_REPORT_LENGTHS.message)
    expect(scrubbed.error.stack.length).toBeLessThanOrEqual(MAX_REPORT_LENGTHS.stack)
    expect(JSON.stringify(scrubbed)).not.toContain(token)
    expect(deep.error.causes.map((cause) => cause.message)).toEqual(['Ytterst', 'Ytre', 'Indre'])
    expect(looped.error).not.toHaveProperty('causes')
    sentReports().forEach((report) => expectTelemetryReport(report, HOST))
  })

  it("reads SharePoint's answer off the error the code comes from, on the page's own host", () => {
    startOnProject('4')
    trackError(
      'ProjectStatusWebPart',
      refusal(429, `${WEB_URL}/_api/web/lists?$filter=Title eq 'x'`)
    )
    trackError('ProjectStatusWebPart', refusal(503, 'https://graph.microsoft.com/v1.0/me'))
    trackError('ProjectStatusWebPart', refusal(404, '/_api/web', { method: 'TRACE' }))
    trackError('ProjectStatusWebPart', Object.assign(new Error('Rar status'), { status: 1000 }))
    trackError('ProjectStatusWebPart', Object.assign(new Error('Uten svar'), { status: 0 }))
    flushTelemetryNow()

    const [throttled, graph, relative, odd, network] = sentReports()
    expect(throttled.sp).toEqual({
      status: 429,
      requestId: golden.sp.requestId,
      path: '/sites/nytt-bygg/_api/web/lists?$filter=[value]'
    })
    expect(graph.sp).toEqual({ status: 503, requestId: golden.sp.requestId })
    expect(relative.sp).toEqual({ status: 404, requestId: golden.sp.requestId, method: 'other' })
    expect(odd).not.toHaveProperty('sp')
    expect(network.sp).toEqual({ status: 0 })
  })

  it('keeps the breadcrumbs of the ten minutes before the error, the last twenty', () => {
    startOnProject('4')
    bed.advance(1)
    trackUsage('ProjectStatusWebPart', 'loaded')
    bed.advance(11 * 60 * 1000)
    for (let index = 0; index < 25; index++) {
      trackUsage('ProjectStatusWebPart', 'statusReport.edited')
      bed.advance(1000)
    }
    trackError('ProjectStatusWebPart', new Error('Feil'))
    flushTelemetryNow()

    const [report] = sentReports()
    expect(report.crumbs).toHaveLength(MAX_REPORT_ITEMS.crumbs)
    expect(report.crumbs[0]).toEqual({
      t: 20000,
      c: 'ProjectStatusWebPart',
      e: 'statusReport.edited'
    })
    expect(report.crumbs[19].t).toBe(1000)
  })

  it('is sent with the site type other while the type is not known', () => {
    startTelemetry(projectPage({ appVersion: '1.16.0', webUrl: WEB_URL, facts: FACTS }))
    attachTelemetryPortal(hubPortal(), settingsMap('4'))
    trackError('ProjectStatusWebPart', new Error('Feil'))
    flushTelemetryNow()
    expect(sentReports()[0].site).toEqual({ s: 'other', url: WEB_URL })
  })

  it("is not made on a page whose web's URL is not valid, nor without the page's facts", () => {
    startOnProject('4', { webUrl: 'https://fabrikam.sharepoint.com/sites/annen' })
    expect(trackError('ProjectStatusWebPart', new Error('Feil'))).toBeUndefined()
    startTelemetry(projectPage({ appVersion: '1.16.0', webUrl: WEB_URL, facts: undefined }))
    expect(trackError('ProjectStatusWebPart', new Error('Annen feil'))).toBeDefined()
    flushTelemetryNow()
    const [report] = sentReports()
    expect(report).not.toHaveProperty('ctx')
    expect(bed.batches()[0].errors).toEqual([{ c: 'ProjectStatusWebPart', code: 'unknown', n: 2 }])
  })

  it('is stopped for the page load when Assist answers that it drops the reports', async () => {
    startOnProject('4')
    bed.fetch.mockResolvedValue({ status: TELEMETRY_REPORTS_DROPPED_STATUS })
    trackError('ProjectStatusWebPart', new Error('Feil'))
    flushTelemetryNow()
    await settle()
    expect(telemetryStore().reportsStopped).toBe(true)

    // The counts go on; the reports, the breadcrumbs and the errors caught do not.
    trackUsage('ProjectStatusWebPart', 'loaded')
    expect(trackError('ProjectStatusWebPart', new Error('Ny feil'))).toBeUndefined()
    expect(telemetryStore().crumbs).toEqual([])
    flushTelemetryNow()
    expect(bed.batches()).toHaveLength(2)
    expect(bed.batches()[1]).not.toHaveProperty('reports')
    expect(bed.batches()[1].errors).toEqual([{ c: 'ProjectStatusWebPart', code: 'unknown', n: 1 }])
  })

  it('reads no answer to a batch without reports', async () => {
    startOnProject('4')
    const status = jest.fn(() => TELEMETRY_REPORTS_DROPPED_STATUS)
    bed.fetch.mockResolvedValue({
      get status() {
        return status()
      }
    })
    trackUsage('ProjectStatusWebPart', 'loaded')
    flushTelemetryNow()
    await settle()
    expect(status).not.toHaveBeenCalled()
    expect(telemetryStore().reportsStopped).toBe(false)
  })

  it('gives its reference through useTelemetry, and none outside a web part', () => {
    startOnProject('4')
    const hostedBy: FC<PropsWithChildren> = ({ children }) => (
      <TelemetryProvider component='ProjectStatusWebPart'>{children}</TelemetryProvider>
    )
    const { result: hosted } = renderHook(() => useTelemetry(), { wrapper: hostedBy })
    const { result: unhosted } = renderHook(() => useTelemetry())
    expect(hosted.current.trackError(new Error('Feil'))).toMatch(/^[0-9a-f]{8}$/)
    expect(unhosted.current.trackError(new Error('Feil'))).toBeUndefined()
  })
})

describe('the reference of a shown error', () => {
  it('is found for the error a report was made for, once the component is on the page', () => {
    startOnProject('4')
    const error = new Error('Feil')
    const reference = trackError('ProjectStatusWebPart', error)
    expect(telemetryReferenceOf(error)).toBe(reference)
    const { result } = renderHook(() => useTelemetryReference(error))
    expect(result.current).toBe(reference)
    // Another error object with the same text is the same error, and gets the same reference.
    const again = new Error('Feil')
    expect(trackError('ProjectStatusWebPart', again)).toBe(reference)
    expect(telemetryReferenceOf(again)).toBe(reference)
  })

  it('is none for an error in no report, or for a value that is no object', () => {
    startOnProject('3')
    const error = new Error('Feil')
    trackError('ProjectStatusWebPart', error)
    expect(telemetryReferenceOf(error)).toBeUndefined()
    expect(telemetryReferenceOf('Feil')).toBeUndefined()
    expect(telemetryReferenceOf(undefined)).toBeUndefined()
    const { result } = renderHook(() => useTelemetryReference(error))
    expect(result.current).toBeUndefined()
  })
})

describe('the page a report describes', () => {
  it('is read from the component context: never who the user is', () => {
    const context = spfxTestContext({ page: 'project' })
    const legacyPageContext: Record<string, unknown> = context.pageContext.legacyPageContext
    legacyPageContext.isSiteOwner = true
    legacyPageContext.webTimeZoneData = OSLO_TIME_ZONE
    const init = telemetryInitFromContext(
      {
        ...context,
        pageContext: { ...context.pageContext, cultureInfo: { currentUICultureName: 'en-US' } },
        sdks: { microsoftTeams: {} }
      },
      { isDebug: false }
    )
    expect(init.webUrl).toBe(PROJECT_URL)
    expect(init.facts).toEqual({
      role: 'owner',
      uiLang: 'en-US',
      siteLang: 'nb-NO',
      siteTimeZone: OSLO_TIME_ZONE,
      shell: 'teams'
    })
    expect(telemetryInitFromContext(spfxTestContext(), { isDebug: false }).facts).toEqual({
      role: 'visitor',
      uiLang: 'nb-NO',
      siteLang: 'nb-NO',
      siteTimeZone: undefined,
      shell: 'browser'
    })
  })

  it.each([
    [{ isExternalGuestUser: true, isSiteAdmin: true }, 'guest'],
    [{ isAnonymousGuestUser: true }, 'guest'],
    [{ isSiteAdmin: true, isSiteOwner: true }, 'admin'],
    [{ isSiteOwner: true }, 'owner'],
    [{ webPermMasks: { High: 432, Low: 1011030767 } }, 'member'],
    [{ webPermMasks: { High: 176, Low: 138612833 } }, 'visitor'],
    [{ webPermMasks: { Low: 'all' } }, 'visitor'],
    [undefined, 'visitor']
  ])('gives the role class of %j as %s', (legacyPageContext, role) => {
    expect(roleOf(legacyPageContext)).toBe(role)
  })

  it('keeps only facts of the contract', () => {
    expect(sanitizePageFacts(undefined)).toBeUndefined()
    expect(sanitizePageFacts({ ...FACTS, role: 'superuser' as any })).toBeUndefined()
    expect(
      sanitizePageFacts({
        role: 'guest',
        uiLang: 'sv-SE' as any,
        siteLang: 'nn-NO' as any,
        siteTimeZone: 'Europe/Oslo' as any,
        shell: 'outlook' as any
      })
    ).toEqual({
      role: 'guest',
      uiLang: 'other',
      siteLang: 'other',
      siteTimeZone: undefined,
      shell: 'browser'
    })
    const unreadable = {
      get legacyPageContext(): Record<string, unknown> {
        throw new Error('Not available')
      }
    }
    expect(telemetryPageFactsFrom(unreadable, false)).toBeUndefined()
  })

  it.each([
    ['/sites/nytt-bygg/SitePages/Prosjektstatus.aspx', 'sitePage'],
    ['/sites/nytt-bygg/Lists/Usikkerhet/AllItems.aspx', 'listView'],
    ['/sites/nytt-bygg/Delte%20dokumenter/Forms/AllItems.aspx', 'listView'],
    ['/sites/nytt-bygg/Lists/Usikkerhet/DispForm.aspx', 'form'],
    ['/sites/nytt-bygg/Delte%20dokumenter/Forms/EditForm.aspx', 'form'],
    ['/sites/nytt-bygg/_layouts/15/viewlsts.aspx', 'system'],
    ['/sites/nytt-bygg', 'other']
  ])('gives the kind of %s as %s', (path, kind) => {
    expect(pageKindOf(path)).toBe(kind)
  })
})

describe('shrinkTelemetryReport', () => {
  const big: ITelemetryReport = {
    ...golden,
    error: { ...golden.error, message: new Array(501).join('m ') },
    log: ['linje']
  }

  it('leaves a report that fits as it is', () => {
    const bytes = utf8ByteLength(JSON.stringify(big))
    expect(shrinkTelemetryReport(big, bytes)).toBe(big)
  })

  it('cuts the message last, and gives nothing when even that does not fit', () => {
    const shortened = shrinkTelemetryReport(big, 1200)
    expect(shortened.error).toEqual({ name: 'Error', message: expect.any(String) })
    expect(shortened.error.message.length).toBeLessThanOrEqual(200)
    expect(shortened).not.toHaveProperty('crumbs')
    expect(shortened).not.toHaveProperty('log')
    expect(shrinkTelemetryReport(big, 100)).toBeUndefined()
  })
})
