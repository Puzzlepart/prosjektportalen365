import {
  ITelemetryBatch,
  MAX_BATCH_BYTES,
  MAX_REPORT_CRUMB_AGE_MS,
  MAX_REPORT_ENTRIES,
  MAX_REPORT_ITEMS,
  MAX_REPORT_LENGTHS,
  TELEMETRY_BROWSERS,
  TELEMETRY_DIAGNOSTICS_ENABLED,
  TELEMETRY_DIAGNOSTICS_LEVEL,
  TELEMETRY_FIELDS,
  TELEMETRY_HTTP_METHODS,
  TELEMETRY_LEVELS,
  TELEMETRY_OPERATING_SYSTEMS,
  TELEMETRY_PAGE_KINDS,
  TELEMETRY_PATTERNS,
  TELEMETRY_REPORT_ENVIRONMENT_ENABLED,
  TELEMETRY_REPORT_FIELDS,
  TELEMETRY_REPORTS_DROPPED_STATUS,
  TELEMETRY_ROLES,
  TELEMETRY_SCRUB_RULES,
  TELEMETRY_SHELLS,
  TELEMETRY_TIMEZONE_OFFSETS,
  TELEMETRY_VIEWPORT_BOUNDS,
  TELEMETRY_VIEWPORTS
} from './contract'
import { utf8ByteLength } from './validate'
import {
  expectTelemetryReport,
  readTelemetryFixture,
  scrubByContract
} from './__fixtures__/reportFixtures'

/** The golden batch of level 4, which Assist keeps a byte-identical copy of. */
const level4Batch = readTelemetryFixture<ITelemetryBatch>('usage-batch-v1-level4.json')

/** The golden batch of level 2. */
const level2Batch = readTelemetryFixture<ITelemetryBatch>('usage-batch-v1.json')

/** The scrub's golden cases, which Assist runs against its copy of the rules too. */
const scrubCases = readTelemetryFixture<Array<{ name: string; input: string; output: string }>>(
  'diagnostics-scrub-cases.json'
)

/**
 * Level 4 (`docs/plans/usage-logging-level-4.md`): a batch may carry diagnostic reports, with the
 * error's text and its context. The contract says what a report may hold, and how its texts are
 * scrubbed on both sides.
 */
describe('level 4 in the usage statistics contract', () => {
  it('adds level 4, and keeps it off until the legal checks are signed', () => {
    expect(TELEMETRY_LEVELS).toEqual([0, 1, 2, 3, 4])
    expect(TELEMETRY_DIAGNOSTICS_LEVEL).toBe(4)
    expect(TELEMETRY_DIAGNOSTICS_ENABLED).toBe(false)
    expect(TELEMETRY_REPORT_ENVIRONMENT_ENABLED).toBe(true)
  })

  it('has the limits of the plan', () => {
    expect(MAX_REPORT_ENTRIES).toBe(10)
    expect(MAX_REPORT_LENGTHS).toEqual({
      name: 100,
      message: 1000,
      stack: 4000,
      componentStack: 2000,
      causeStack: 1500,
      logLine: 200,
      url: 512
    })
    expect(MAX_REPORT_ITEMS).toEqual({ causes: 3, log: 30, crumbs: 20, bundles: 6 })
    expect(MAX_REPORT_CRUMB_AGE_MS).toBe(10 * 60 * 1000)
    expect(TELEMETRY_TIMEZONE_OFFSETS).toEqual({ min: -12 * 60, max: 14 * 60 })
    expect(TELEMETRY_REPORTS_DROPPED_STATUS).toBe(202)
  })

  it('has the values of the plan, none of which can carry a URL, an address or free text', () => {
    expect(TELEMETRY_PAGE_KINDS).toEqual(['sitePage', 'listView', 'form', 'system', 'other'])
    expect(TELEMETRY_ROLES).toEqual(['admin', 'owner', 'member', 'visitor', 'guest'])
    expect(TELEMETRY_SHELLS).toEqual(['browser', 'teams'])
    expect(TELEMETRY_BROWSERS).toEqual(['edge', 'chrome', 'firefox', 'safari', 'other'])
    expect(TELEMETRY_OPERATING_SYSTEMS).toEqual([
      'windows',
      'macos',
      'ios',
      'android',
      'linux',
      'other'
    ])
    expect(TELEMETRY_VIEWPORTS).toEqual(['small', 'medium', 'large'])
    expect(TELEMETRY_VIEWPORT_BOUNDS).toEqual([0, 640, 1024])
    expect(TELEMETRY_HTTP_METHODS).toEqual([
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'MERGE',
      'DELETE',
      'other'
    ])
    const values: string[] = [
      ...TELEMETRY_PAGE_KINDS,
      ...TELEMETRY_ROLES,
      ...TELEMETRY_SHELLS,
      ...TELEMETRY_BROWSERS,
      ...TELEMETRY_OPERATING_SYSTEMS,
      ...TELEMETRY_VIEWPORTS,
      ...TELEMETRY_HTTP_METHODS
    ]
    values.forEach((value) => expect(value).toMatch(/^[A-Za-z][A-Za-z._]{1,39}$/))
  })

  it('names the fields of a report, and puts pageId and reports last in a batch', () => {
    expect(TELEMETRY_FIELDS.envelope.slice(-2)).toEqual(['pageId', 'reports'])
    expect(TELEMETRY_REPORT_FIELDS).toEqual({
      report: [
        'id',
        'at',
        'c',
        'code',
        'http',
        'n',
        'site',
        'page',
        'error',
        'sp',
        'log',
        'crumbs',
        'ctx',
        'env'
      ],
      site: ['s', 'url'],
      page: ['kind', 'path'],
      error: ['name', 'message', 'stack', 'componentStack', 'causes'],
      cause: ['name', 'message', 'stack'],
      sp: ['status', 'requestId', 'method', 'path'],
      crumb: ['t', 'c', 'e', 'v'],
      ctx: ['role', 'bundles', 'uiLang', 'siteLang', 'siteTz', 'shell'],
      env: ['browser', 'browserMajor', 'os', 'viewport', 'tz']
    })
    expect(TELEMETRY_PATTERNS.reportTime.test('2026-12-01T09:15:42Z')).toBe(true)
    expect(TELEMETRY_PATTERNS.reportTime.test('2026-12-01T09:15:42.123Z')).toBe(false)
    expect(TELEMETRY_PATTERNS.reportTime.test('2026-12-01T10:15:42+01:00')).toBe(false)
  })

  it('has a golden batch of level 4 that holds only what the contract allows', () => {
    Object.keys(level4Batch).forEach((key) => expect(TELEMETRY_FIELDS.envelope).toContain(key))
    expect(level4Batch.level).toBe(TELEMETRY_DIAGNOSTICS_LEVEL)
    expect(TELEMETRY_PATTERNS.guid.test(level4Batch.pageId ?? '')).toBe(true)
    const reports = level4Batch.reports ?? []
    expect(reports.length).toBeGreaterThan(0)
    expect(reports.length).toBeLessThanOrEqual(MAX_REPORT_ENTRIES)
    reports.forEach((report) => expectTelemetryReport(report, level4Batch.host))
    expect(utf8ByteLength(JSON.stringify(level4Batch))).toBeLessThanOrEqual(MAX_BATCH_BYTES)
  })

  it('counts the error each report describes, as level 3 does', () => {
    const reports = level4Batch.reports ?? []
    reports.forEach((report) =>
      expect(level4Batch.errors).toContainEqual(
        expect.objectContaining({ c: report.c, code: report.code, http: report.http })
      )
    )
  })

  it("counts every breadcrumb's event in the batch's usage", () => {
    const reports = level4Batch.reports ?? []
    reports.forEach((report) =>
      (report.crumbs ?? []).forEach((crumb) =>
        expect(level4Batch.usage).toContainEqual(
          expect.objectContaining({ c: crumb.c, e: crumb.e, s: report.site.s })
        )
      )
    )
  })

  it('has no level 4 field in the golden batch of level 2', () => {
    expect(level2Batch.level).toBeLessThan(TELEMETRY_DIAGNOSTICS_LEVEL)
    expect(level2Batch).not.toHaveProperty('pageId')
    expect(level2Batch).not.toHaveProperty('reports')
  })
})

describe('the scrub rules of level 4', () => {
  scrubCases.forEach((scrubCase) => {
    it(`scrubs ${scrubCase.name}, and leaves the result as it is when scrubbed again`, () => {
      expect(scrubByContract(scrubCase.input)).toBe(scrubCase.output)
      expect(scrubByContract(scrubCase.output)).toBe(scrubCase.output)
    })
  })

  it('has a golden case for every rule, and global patterns that replace every match', () => {
    const names = TELEMETRY_SCRUB_RULES.map((rule) => rule.name)
    expect(new Set(names).size).toBe(names.length)
    TELEMETRY_SCRUB_RULES.forEach((rule) => {
      expect(rule.pattern.global).toBe(true)
      const changed = scrubCases.filter(
        (scrubCase) => scrubCase.input.replace(rule.pattern, rule.replacement) !== scrubCase.input
      )
      expect({ rule: rule.name, cases: changed.length }).not.toEqual({ rule: rule.name, cases: 0 })
    })
  })
})
