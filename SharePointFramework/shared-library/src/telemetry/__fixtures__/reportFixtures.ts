import * as fs from 'fs'
import * as path from 'path'
import {
  ITelemetryReport,
  ITelemetryReportCause,
  MAX_ENTRY_COUNT,
  MAX_REPORT_CRUMB_AGE_MS,
  MAX_REPORT_ITEMS,
  MAX_REPORT_LENGTHS,
  TELEMETRY_BROWSERS,
  TELEMETRY_COMPONENTS,
  TELEMETRY_ERROR_CODES,
  TELEMETRY_HTTP_METHODS,
  TELEMETRY_HTTP_STATUSES,
  TELEMETRY_HUB_LANGUAGES,
  TELEMETRY_OPERATING_SYSTEMS,
  TELEMETRY_PAGE_KINDS,
  TELEMETRY_PATTERNS,
  TELEMETRY_REPORT_FIELDS,
  TELEMETRY_ROLES,
  TELEMETRY_SCRUB_RULES,
  TELEMETRY_SHELLS,
  TELEMETRY_SITE_TYPES,
  TELEMETRY_TIMEZONE_OFFSETS,
  TELEMETRY_VIEWPORTS
} from '../contract'
import { isTelemetryUsage } from '../validate'

/**
 * What the tests of level 4 share: the golden fixtures, the contract's scrub applied as both sides
 * apply it, and a check of a report against the contract at every depth. The contract's tests check
 * the golden batch with it, and the report builder's tests what it builds.
 *
 * It calls Jest, so it lives in `__fixtures__`, out of the coverage figures and the package.
 */

/** The fixtures, read from `src`: the compiled tests run in `lib-commonjs`. */
const FIXTURES = path.resolve(__dirname, '../../../src/telemetry/__fixtures__')

/** A fixture of this folder, parsed. */
export function readTelemetryFixture<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(FIXTURES, name), 'utf8'))
}

/** The contract's scrub rules applied in their order: the reference both sides must match. */
export function scrubByContract(text: string): string {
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
  expect(scrubByContract(text)).toBe(text)
}

/** Whether a value is a whole number from `min` to `max`. */
function isIntegerIn(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && value % 1 === 0 && value >= min && value <= max
}

/** Asserts that an offset from UTC, in minutes, is one a time zone can have. */
function expectOffset(offset: number): void {
  const { min, max } = TELEMETRY_TIMEZONE_OFFSETS
  expect(isIntegerIn(offset, min, max)).toBe(true)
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

/**
 * Asserts that a report holds only what the contract allows, within its limits, with every text
 * scrubbed.
 *
 * @param report The report
 * @param host The batch's host, which the site's URL is on
 */
export function expectTelemetryReport(report: ITelemetryReport, host: string): void {
  expectFields(report, TELEMETRY_REPORT_FIELDS.report)
  expect(TELEMETRY_PATTERNS.guid.test(report.id)).toBe(true)
  expect(TELEMETRY_PATTERNS.reportTime.test(report.at)).toBe(true)
  expect(TELEMETRY_COMPONENTS).toContain(report.c)
  expect(TELEMETRY_ERROR_CODES).toContain(report.code)
  if (report.http !== undefined) expect(TELEMETRY_HTTP_STATUSES).toContain(report.http)
  expect(isIntegerIn(report.n, 1, MAX_ENTRY_COUNT)).toBe(true)

  expectFields(report.site, TELEMETRY_REPORT_FIELDS.site)
  expect(TELEMETRY_SITE_TYPES).toContain(report.site.s)
  const origin = `https://${host}`
  expect(report.site.url === origin || report.site.url.indexOf(`${origin}/`) === 0).toBe(true)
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
    expect(isIntegerIn(report.env.browserMajor, 0, 999)).toBe(true)
    expect(TELEMETRY_OPERATING_SYSTEMS).toContain(report.env.os)
    expect(TELEMETRY_VIEWPORTS).toContain(report.env.viewport)
    expectOffset(report.env.tz)
  }
}
