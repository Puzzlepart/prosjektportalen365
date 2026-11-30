import * as fs from 'fs'
import * as path from 'path'
import {
  ITelemetryBatch,
  ITelemetryReport,
  ITelemetryReportCause,
  MAX_BATCH_BYTES,
  MAX_ENTRY_COUNT,
  MAX_REPORT_CRUMB_AGE_MS,
  MAX_REPORT_ENTRIES,
  MAX_REPORT_ITEMS,
  MAX_REPORT_LENGTHS,
  TELEMETRY_BROWSERS,
  TELEMETRY_COMPONENTS,
  TELEMETRY_DIAGNOSTICS_ENABLED,
  TELEMETRY_DIAGNOSTICS_LEVEL,
  TELEMETRY_ERROR_CODES,
  TELEMETRY_FIELDS,
  TELEMETRY_HTTP_METHODS,
  TELEMETRY_HTTP_STATUSES,
  TELEMETRY_HUB_LANGUAGES,
  TELEMETRY_LEVELS,
  TELEMETRY_OPERATING_SYSTEMS,
  TELEMETRY_PAGE_KINDS,
  TELEMETRY_PATTERNS,
  TELEMETRY_REPORT_FIELDS,
  TELEMETRY_REPORTS_DROPPED_STATUS,
  TELEMETRY_ROLES,
  TELEMETRY_SCRUB_RULES,
  TELEMETRY_SHELLS,
  TELEMETRY_SITE_TYPES,
  TELEMETRY_TIMEZONE_OFFSETS,
  TELEMETRY_VIEWPORT_BOUNDS,
  TELEMETRY_VIEWPORTS
} from './contract'
import { isTelemetryUsage, utf8ByteLength } from './validate'

/** The fixtures, read from `src`: the compiled test runs in `lib-commonjs/telemetry`. */
const FIXTURES = path.resolve(__dirname, '../../src/telemetry/__fixtures__')

/** A fixture, parsed. */
function readFixture<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(FIXTURES, name), 'utf8'))
}

/** The golden batch of level 4, which Assist keeps a byte-identical copy of. */
const level4Batch = readFixture<ITelemetryBatch>('usage-batch-v1-level4.json')

/** The golden batch of level 2. */
const level2Batch = readFixture<ITelemetryBatch>('usage-batch-v1.json')

/** The scrub's golden cases, which Assist runs against its copy of the rules too. */
const scrubCases = readFixture<Array<{ name: string; input: string; output: string }>>(
  'diagnostics-scrub-cases.json'
)

/** The contract's scrub rules applied in their order, as the browser and Assist apply them. */
function scrub(text: string): string {
  return TELEMETRY_SCRUB_RULES.reduce<string>(
    (value, rule) => value.replace(rule.pattern, rule.replacement),
    text
  )
}

/** Asserts that an object has no field the contract does not name for it. */
function expectFields(value: object, fields: readonly string[]): void {
  Object.keys(value).forEach((key) => expect(fields).toContain(key))
}

/** Asserts that a text is within its length, and is what the scrub leaves of it. */
function expectScrubbedText(text: string | undefined, maxLength: number): void {
  if (text === undefined) return
  expect(typeof text).toBe('string')
  expect(text.length).toBeLessThanOrEqual(maxLength)
  expect(scrub(text)).toBe(text)
}

/** Whether a value is a whole number from `min` to `max`. */
function isIntegerIn(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && value % 1 === 0 && value >= min && value <= max
}

/** Asserts that an offset from UTC, in minutes, is one a time zone can have. */
function expectOffset(offset: number): void {
  expect(isIntegerIn(offset, TELEMETRY_TIMEZONE_OFFSETS.min, TELEMETRY_TIMEZONE_OFFSETS.max)).toBe(
    true
  )
}

/** Asserts that an error or one of its causes has the contract's fields and scrubbed texts. */
function expectCause(
  cause: ITelemetryReportCause,
  fields: readonly string[],
  stackLength: number
): void {
  expectFields(cause, fields)
  expectScrubbedText(cause.name, MAX_REPORT_LENGTHS.name)
  expectScrubbedText(cause.message, MAX_REPORT_LENGTHS.message)
  expectScrubbedText(cause.stack, stackLength)
}

/** Asserts that a report holds only what the contract allows, within its limits. */
function expectReport(report: ITelemetryReport, host: string): void {
  expectFields(report, TELEMETRY_REPORT_FIELDS.report)
  expect(TELEMETRY_PATTERNS.guid.test(report.id)).toBe(true)
  expect(TELEMETRY_PATTERNS.reportTime.test(report.at)).toBe(true)
  expect(TELEMETRY_COMPONENTS).toContain(report.c)
  expect(TELEMETRY_ERROR_CODES).toContain(report.code)
  if (report.http !== undefined) expect(TELEMETRY_HTTP_STATUSES).toContain(report.http)
  expect(isIntegerIn(report.n, 1, MAX_ENTRY_COUNT)).toBe(true)

  expectFields(report.site, TELEMETRY_REPORT_FIELDS.site)
  expect(TELEMETRY_SITE_TYPES).toContain(report.site.s)
  expect(report.site.url.indexOf(`https://${host}/`)).toBe(0)
  expect(report.site.url).not.toMatch(/[?#]/)
  expectScrubbedText(report.site.url, MAX_REPORT_LENGTHS.url)

  expectFields(report.page, TELEMETRY_REPORT_FIELDS.page)
  expect(TELEMETRY_PAGE_KINDS).toContain(report.page.kind)
  expect(report.page.path).toMatch(/^\/[^?#]*$/)
  expectScrubbedText(report.page.path, MAX_REPORT_LENGTHS.url)

  expectCause(report.error, TELEMETRY_REPORT_FIELDS.error, MAX_REPORT_LENGTHS.stack)
  expectScrubbedText(report.error.componentStack, MAX_REPORT_LENGTHS.componentStack)
  const causes = report.error.causes ?? []
  expect(causes.length).toBeLessThanOrEqual(MAX_REPORT_ITEMS.causes)
  causes.forEach((cause) =>
    expectCause(cause, TELEMETRY_REPORT_FIELDS.cause, MAX_REPORT_LENGTHS.causeStack)
  )

  if (report.sp) {
    expectFields(report.sp, TELEMETRY_REPORT_FIELDS.sp)
    expect(isIntegerIn(report.sp.status, 0, 599)).toBe(true)
    if (report.sp.requestId !== undefined) {
      expect(TELEMETRY_PATTERNS.guid.test(report.sp.requestId)).toBe(true)
    }
    if (report.sp.method !== undefined) expect(TELEMETRY_HTTP_METHODS).toContain(report.sp.method)
    expectScrubbedText(report.sp.path, MAX_REPORT_LENGTHS.url)
  }

  const log = report.log ?? []
  expect(log.length).toBeLessThanOrEqual(MAX_REPORT_ITEMS.log)
  log.forEach((line) => expectScrubbedText(line, MAX_REPORT_LENGTHS.logLine))
  if (log.length > 0) expect(report.c).toBe('ProjectSetup')

  const crumbs = report.crumbs ?? []
  expect(crumbs.length).toBeLessThanOrEqual(MAX_REPORT_ITEMS.crumbs)
  crumbs.forEach((crumb) => {
    expectFields(crumb, TELEMETRY_REPORT_FIELDS.crumb)
    expect(isIntegerIn(crumb.t, 0, MAX_REPORT_CRUMB_AGE_MS)).toBe(true)
    expect(isTelemetryUsage(crumb.c, crumb.e, crumb.v)).toBe(true)
  })

  if (report.ctx) {
    expectFields(report.ctx, TELEMETRY_REPORT_FIELDS.ctx)
    expect(TELEMETRY_ROLES).toContain(report.ctx.role)
    expect(report.ctx.bundles.length).toBeGreaterThan(0)
    expect(report.ctx.bundles.length).toBeLessThanOrEqual(MAX_REPORT_ITEMS.bundles)
    report.ctx.bundles.forEach((version) =>
      expect(TELEMETRY_PATTERNS.version.test(version)).toBe(true)
    )
    expect(TELEMETRY_HUB_LANGUAGES).toContain(report.ctx.uiLang)
    expect(TELEMETRY_HUB_LANGUAGES).toContain(report.ctx.siteLang)
    if (report.ctx.siteTz !== undefined) expectOffset(report.ctx.siteTz)
    expect(TELEMETRY_SHELLS).toContain(report.ctx.shell)
  }

  if (report.env) {
    expectFields(report.env, TELEMETRY_REPORT_FIELDS.env)
    expect(TELEMETRY_BROWSERS).toContain(report.env.browser)
    expect(isIntegerIn(report.env.browserMajor, 1, 999)).toBe(true)
    expect(TELEMETRY_OPERATING_SYSTEMS).toContain(report.env.os)
    expect(TELEMETRY_VIEWPORTS).toContain(report.env.viewport)
    expectOffset(report.env.tz)
  }
}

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
    expectFields(level4Batch, TELEMETRY_FIELDS.envelope)
    expect(level4Batch.level).toBe(TELEMETRY_DIAGNOSTICS_LEVEL)
    expect(TELEMETRY_PATTERNS.guid.test(level4Batch.pageId ?? '')).toBe(true)
    const reports = level4Batch.reports ?? []
    expect(reports.length).toBeGreaterThan(0)
    expect(reports.length).toBeLessThanOrEqual(MAX_REPORT_ENTRIES)
    reports.forEach((report) => expectReport(report, level4Batch.host))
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

  it('has no level 4 field in the golden batch of level 2', () => {
    expect(level2Batch.level).toBeLessThan(TELEMETRY_DIAGNOSTICS_LEVEL)
    expect(level2Batch).not.toHaveProperty('pageId')
    expect(level2Batch).not.toHaveProperty('reports')
  })
})

describe('the scrub rules of level 4', () => {
  scrubCases.forEach((scrubCase) => {
    it(`scrubs ${scrubCase.name}, and leaves the result as it is when scrubbed again`, () => {
      expect(scrub(scrubCase.input)).toBe(scrubCase.output)
      expect(scrub(scrubCase.output)).toBe(scrubCase.output)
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
