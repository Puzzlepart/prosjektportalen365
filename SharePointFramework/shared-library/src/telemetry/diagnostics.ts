import { ISiteTimeZone } from '../util/pageContext'
import { siteOffsetMinutes } from '../util/siteTimeZone'
import {
  ITelemetryReport,
  ITelemetryReportCause,
  ITelemetryReportContext,
  ITelemetryReportCrumb,
  ITelemetryReportError,
  ITelemetryReportPage,
  ITelemetryReportSharePoint,
  ITelemetryReportSite,
  MAX_ENTRY_COUNT,
  MAX_REPORT_CRUMB_AGE_MS,
  MAX_REPORT_ENTRIES,
  MAX_REPORT_ITEMS,
  MAX_REPORT_LENGTHS,
  TELEMETRY_DIAGNOSTICS_ENABLED,
  TELEMETRY_DIAGNOSTICS_LEVEL,
  TELEMETRY_HTTP_METHODS,
  TELEMETRY_HUB_LANGUAGES,
  TELEMETRY_REPORT_FIELDS,
  TELEMETRY_ROLES,
  TELEMETRY_SHELLS,
  TelemetryComponent,
  TelemetryEvent,
  TelemetryHttpMethod,
  TelemetryHubLanguage,
  TelemetryPageKind,
  TelemetryRole,
  TelemetryVariant
} from './contract'
import { readTelemetryEnvironment } from './environment'
import { httpStatusOf, tellingErrorOf } from './errorCode'
import { hubLanguageFromLcid } from './heartbeat'
import { scrubTelemetryText } from './scrub'
import {
  isTelemetryLevelClosed,
  ITelemetryCaughtError,
  ITelemetryCrumb,
  ITelemetryPage,
  ITelemetryPageFacts,
  ITelemetryStore
} from './store'
import {
  inFieldOrder,
  normalizeGuid,
  randomGuid,
  telemetryOffset,
  utf8ByteLength
} from './validate'

/**
 * Diagnostic reports (level 4): the one module that reads an error's name, message, stack and
 * causes, and only once the gate's decision says level 4. Below it, and while level 4 is off in
 * the release (`TELEMETRY_DIAGNOSTICS_ENABLED`), nothing here reads anything.
 */

/** What a caller passes to `trackError` beside the error or the code, for a report (level 4). */
export interface ITelemetryErrorDetail {
  /**
   * The caught error, from a caller that passes a code of its own (`render_failed`,
   * `provisioning_failed`)
   */
  error?: unknown
  /** React's component stack, from an error boundary's `componentDidCatch` */
  componentStack?: string
  /**
   * The provisioning engine's warnings and errors, from ProjectSetup only: lines, or entries with
   * a `message` and a `level` of `error` or `warning`
   */
  log?: unknown
}

/** The parts of SharePoint's page context a report's context is read from. */
export interface ITelemetryFactsSource {
  web?: { language?: unknown }
  cultureInfo?: { currentUICultureName?: unknown }
  legacyPageContext?: Record<string, any>
}

/** `EditListItems` in the low word of SharePoint's permission mask: the user edits content. */
const EDIT_LIST_ITEMS = 0x4

/** The length a message is cut to when a report is shortened to fit a batch. */
const SHRUNK_MESSAGE_LENGTH = 200

/** The reference code's length: the first characters of the report's id. */
const REFERENCE_LENGTH = 8

/** Whether a list of the contract holds the value. */
function isOneOf<T>(list: readonly T[], value: unknown): value is T {
  return list.indexOf(value as T) !== -1
}

/** A text property of a value, or `undefined` when the value has none. */
function textOf(value: unknown, key: string): string | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const text = (value as Record<string, unknown>)[key]
  return typeof text === 'string' ? text : undefined
}

/** A copy of the object without the key. */
function without<T extends object>(value: T, key: keyof T): T {
  const copy = { ...value }
  delete (copy as Record<string, unknown>)[key as string]
  return copy
}

/** The time of an error as a report gives it: ISO 8601 in UTC, to the second. */
function reportTimeOf(at: number): string {
  return new Date(at).toISOString().replace(/\.\d{3}Z$/, 'Z')
}

/**
 * The kind of page a path is: a form, a list or library view, a site page, a system page under
 * `_layouts`, or something else.
 *
 * @param path The path of the page's address
 */
export function pageKindOf(path: string): TelemetryPageKind {
  const lower = path.toLowerCase()
  if (lower.indexOf('/_layouts/') !== -1) return 'system'
  if (/\/(dispform|editform|newform)\.aspx$/.test(lower)) return 'form'
  if (lower.indexOf('/sitepages/') !== -1) return 'sitePage'
  if (lower.indexOf('/lists/') !== -1 || lower.indexOf('/forms/') !== -1) return 'listView'
  return 'other'
}

/**
 * The user's role class on the site, from SharePoint's page context, never who the user is: a
 * guest, a site collection administrator, an owner, a member who can edit the site's content, or
 * a visitor.
 *
 * @param legacyPageContext SharePoint's `legacyPageContext`
 */
export function roleOf(legacyPageContext: Record<string, any> | undefined): TelemetryRole {
  const context = legacyPageContext ?? {}
  if (context.isAnonymousGuestUser === true || context.isExternalGuestUser === true) return 'guest'
  if (context.isSiteAdmin === true) return 'admin'
  if (context.isSiteOwner === true) return 'owner'
  const low = Number(context.webPermMasks?.Low)
  return isFinite(low) && (low & EDIT_LIST_ITEMS) === EDIT_LIST_ITEMS ? 'member' : 'visitor'
}

/** The language of a culture name (`nb-NO`), as a report names it. */
function languageOfCulture(name: unknown): TelemetryHubLanguage {
  const culture = typeof name === 'string' ? name.toLowerCase() : ''
  if (culture === 'nb-no') return 'nb-NO'
  return culture === 'en-us' ? 'en-US' : 'other'
}

/**
 * What a report says about the page (`ctx`), read from SharePoint's page context: the user's role
 * class and SharePoint language, the site's language and time zone, and whether the page runs in
 * Teams. Never who the user is. `undefined` when the context cannot be read.
 *
 * @param pageContext The component's `pageContext`
 * @param inTeams Whether the component runs in Teams (`context.sdks.microsoftTeams`)
 */
export function telemetryPageFactsFrom(
  pageContext: ITelemetryFactsSource,
  inTeams: boolean
): ITelemetryPageFacts | undefined {
  try {
    const zone = pageContext.legacyPageContext?.webTimeZoneData
    return {
      role: roleOf(pageContext.legacyPageContext),
      uiLang: languageOfCulture(pageContext.cultureInfo?.currentUICultureName),
      siteLang: hubLanguageFromLcid(pageContext.web?.language),
      siteTimeZone: zone && typeof zone === 'object' ? zone : undefined,
      shell: inTeams ? 'teams' : 'browser'
    }
  } catch {
    return undefined
  }
}

/**
 * The page's facts with only the contract's values: a role that is not one leaves the facts out,
 * an unknown language becomes `other` and an unknown shell `browser`.
 *
 * @param facts The facts as a bundle passed them
 */
export function sanitizePageFacts(
  facts: ITelemetryPageFacts | undefined
): ITelemetryPageFacts | undefined {
  if (!facts || typeof facts !== 'object' || !isOneOf(TELEMETRY_ROLES, facts.role)) {
    return undefined
  }
  const zone = facts.siteTimeZone
  return {
    role: facts.role,
    uiLang: isOneOf(TELEMETRY_HUB_LANGUAGES, facts.uiLang) ? facts.uiLang : 'other',
    siteLang: isOneOf(TELEMETRY_HUB_LANGUAGES, facts.siteLang) ? facts.siteLang : 'other',
    siteTimeZone: zone && typeof zone === 'object' ? zone : undefined,
    shell: isOneOf(TELEMETRY_SHELLS, facts.shell) ? facts.shell : 'browser'
  }
}

/** An error, or one it was made from, as a report gives it: every text scrubbed and cut. */
function describeCause(value: unknown, stackLength: number): ITelemetryReportCause {
  const message = typeof value === 'string' ? value : (textOf(value, 'message') ?? '')
  const stack = textOf(value, 'stack')
  return inFieldOrder<ITelemetryReportCause>(TELEMETRY_REPORT_FIELDS.cause, {
    name: scrubTelemetryText(textOf(value, 'name') || 'Error', MAX_REPORT_LENGTHS.name),
    message: scrubTelemetryText(message, MAX_REPORT_LENGTHS.message),
    stack: stack ? scrubTelemetryText(stack, stackLength) : undefined
  })
}

/**
 * The errors the error was made from (`cause`), nearest first, up to three. A cause that points
 * back at an error of the chain ends it.
 */
function causesOf(error: unknown): ITelemetryReportCause[] {
  const causes: ITelemetryReportCause[] = []
  const chain: unknown[] = [error]
  let current = error
  while (causes.length < MAX_REPORT_ITEMS.causes && current && typeof current === 'object') {
    const cause = (current as Record<string, unknown>).cause
    if (!cause || (typeof cause !== 'object' && typeof cause !== 'string')) break
    if (chain.indexOf(cause) !== -1) break
    causes.push(describeCause(cause, MAX_REPORT_LENGTHS.causeStack))
    chain.push(cause)
    current = cause
  }
  return causes
}

/**
 * The error of a report: the caught error's name, message, stack and causes, with React's
 * component stack. A caller that passed only a code has its code for the message.
 */
function describeError(caught: ITelemetryCaughtError): ITelemetryReportError {
  const { error, code, componentStack } = caught
  const isError = (!!error && typeof error === 'object') || typeof error === 'string'
  const causes = isError ? causesOf(error) : []
  return inFieldOrder<ITelemetryReportError>(TELEMETRY_REPORT_FIELDS.error, {
    ...(isError
      ? describeCause(error, MAX_REPORT_LENGTHS.stack)
      : { name: 'Error', message: code }),
    componentStack:
      typeof componentStack === 'string' && componentStack
        ? scrubTelemetryText(componentStack, MAX_REPORT_LENGTHS.componentStack)
        : undefined,
    causes: causes.length ? causes : undefined
  })
}

/** A header of a fetch response, or `undefined`. */
function headerOf(response: any, name: string): string | undefined {
  if (!response?.headers || typeof response.headers.get !== 'function') return undefined
  const value = response.headers.get(name)
  return typeof value === 'string' ? value : undefined
}

/** The request's method as a report names it: one of the contract's, `other`, or `undefined`. */
function methodOf(value: unknown): TelemetryHttpMethod | undefined {
  if (typeof value !== 'string' || !value) return undefined
  const method = value.toUpperCase()
  return isOneOf(TELEMETRY_HTTP_METHODS, method) ? method : 'other'
}

/**
 * The path of the request that failed, with its query's names and without their values, when it
 * went to the page's own host: a request to another service is no SharePoint answer.
 */
function requestPathOf(url: unknown, host: string): string | undefined {
  if (typeof url !== 'string' || !url || !host) return undefined
  try {
    const parsed = new URL(url)
    if (parsed.host.toLowerCase() !== host) return undefined
    return scrubTelemetryText(`${parsed.pathname}${parsed.search}`, MAX_REPORT_LENGTHS.url)
  } catch {
    return undefined
  }
}

/**
 * SharePoint's answer to the request that failed (`sp`): its status, request id
 * (`sprequestguid`), method and path. Read off the error the error code is read from
 * (`tellingErrorOf`), when that error has an HTTP status.
 */
function sharePointOf(error: unknown, host: string): ITelemetryReportSharePoint | undefined {
  if (!error || typeof error !== 'object') return undefined
  const telling = tellingErrorOf(error) as Record<string, any>
  const status = httpStatusOf(telling)
  if (typeof status !== 'number' || status % 1 !== 0 || status < 0 || status > 599) return undefined
  const response = telling.response
  return inFieldOrder<ITelemetryReportSharePoint>(TELEMETRY_REPORT_FIELDS.sp, {
    status,
    requestId: normalizeGuid(headerOf(response, 'sprequestguid')) || undefined,
    method: methodOf(telling.method ?? telling.request?.method),
    path: requestPathOf(response?.url ?? telling.url, host)
  })
}

/** The provisioning engine's last warnings and errors, each line scrubbed and cut. */
function logOf(log: unknown): string[] | undefined {
  if (!Array.isArray(log)) return undefined
  const lines = log
    .map((entry) => {
      if (typeof entry === 'string') return entry
      const message = textOf(entry, 'message')
      const level = textOf(entry, 'level')
      return message && (level === 'error' || level === 'warning')
        ? `${level}: ${message}`
        : message
    })
    .filter((line) => !!line)
    .slice(-MAX_REPORT_ITEMS.log)
    .map((line) => scrubTelemetryText(line, MAX_REPORT_LENGTHS.logLine))
  return lines.length ? lines : undefined
}

/** The usage events of the ten minutes before the error, oldest first, the last twenty. */
function crumbsBefore(store: ITelemetryStore, at: number): ITelemetryReportCrumb[] | undefined {
  const crumbs = store.crumbs
    .filter((crumb) => crumb.at <= at && at - crumb.at <= MAX_REPORT_CRUMB_AGE_MS)
    .slice(-MAX_REPORT_ITEMS.crumbs)
    .map((crumb) =>
      inFieldOrder<ITelemetryReportCrumb>(TELEMETRY_REPORT_FIELDS.crumb, {
        t: at - crumb.at,
        c: crumb.c,
        e: crumb.e,
        v: crumb.v
      })
    )
  return crumbs.length ? crumbs : undefined
}

/** The site's offset from UTC at the time of the error, in minutes. */
function siteOffsetAt(zone: ISiteTimeZone | undefined, at: number): number | undefined {
  if (!zone) return undefined
  try {
    return telemetryOffset(siteOffsetMinutes(new Date(at), zone))
  } catch {
    return undefined
  }
}

/** The page's context (`ctx`), from the facts the bundle read when it started. */
function contextOf(
  store: ITelemetryStore,
  page: ITelemetryPage,
  at: number
): ITelemetryReportContext | undefined {
  const { facts } = page
  const bundles = store.bundleVersions.slice(0, MAX_REPORT_ITEMS.bundles)
  if (!facts || !bundles.length) return undefined
  return inFieldOrder<ITelemetryReportContext>(TELEMETRY_REPORT_FIELDS.ctx, {
    role: facts.role,
    bundles,
    uiLang: facts.uiLang,
    siteLang: facts.siteLang,
    siteTz: siteOffsetAt(facts.siteTimeZone, at),
    shell: facts.shell
  })
}

/**
 * Builds the report of a caught error, or counts it on the report of the same error that waits
 * for a flush. The error is the same when its component, code, status, name and message are. One
 * page load reports up to ten errors, and each once: a repeat after its report was sent gives
 * that report's reference, and adds nothing. A page whose web's URL is not valid has no report.
 *
 * @returns The report's reference code
 */
function buildTelemetryReport(
  store: ITelemetryStore,
  caught: ITelemetryCaughtError
): string | undefined {
  const { page } = caught
  if (!page.webUrl) return undefined
  const error = describeError(caught)
  const fingerprint = [caught.component, caught.code, caught.http, error.name, error.message].join(
    '|'
  )
  const waiting = store.reports[fingerprint]
  if (waiting) waiting.report.n = Math.min(MAX_ENTRY_COUNT, waiting.report.n + 1)
  const known = store.reportedErrors[fingerprint]
  if (known) return rememberReference(store, caught.error, known)
  if (Object.keys(store.reportedErrors).length >= MAX_REPORT_ENTRIES) return undefined
  store.pageId = store.pageId || randomGuid()
  const id = randomGuid()
  const report = inFieldOrder<ITelemetryReport>(TELEMETRY_REPORT_FIELDS.report, {
    id,
    at: reportTimeOf(caught.at),
    c: caught.component,
    code: caught.code,
    http: caught.http,
    n: 1,
    // The site's type is filled in when the report is sent (`takeTelemetryReports`).
    site: inFieldOrder<ITelemetryReportSite>(TELEMETRY_REPORT_FIELDS.site, {
      s: 'other',
      url: scrubTelemetryText(page.webUrl, MAX_REPORT_LENGTHS.url)
    }),
    page: inFieldOrder<ITelemetryReportPage>(TELEMETRY_REPORT_FIELDS.page, {
      kind: pageKindOf(caught.path),
      path: scrubTelemetryText(caught.path, MAX_REPORT_LENGTHS.url)
    }),
    error,
    sp: sharePointOf(caught.error, page.host),
    log: caught.component === 'ProjectSetup' ? logOf(caught.log) : undefined,
    crumbs: crumbsBefore(store, caught.at),
    ctx: contextOf(store, page, caught.at),
    env: readTelemetryEnvironment(caught.at)
  })
  const reference = id.slice(0, REFERENCE_LENGTH)
  store.reports[fingerprint] = { report, siteId: page.siteId }
  store.reportedErrors[fingerprint] = reference
  return rememberReference(store, caught.error, reference)
}

/**
 * Remembers the reference code for the error object, for the component that shows the error
 * (`telemetryReferenceOf`), and gives it back.
 */
function rememberReference(store: ITelemetryStore, error: unknown, reference: string): string {
  if (error && typeof error === 'object') store.errorReferences.set(error, reference)
  return reference
}

/**
 * Takes a caught error for a report (level 4), after `trackError` has counted it at level 3.
 * Nothing happens while level 4 is off in the release, below level 4, or once Assist has said it
 * drops the page's reports. While the gate's decision is pending, up to ten errors are kept as
 * they are, unread, until the decision builds or drops them (`settleCaughtErrors`). Only at level
 * 4 is the error read: its report is built, scrubbed and cut.
 *
 * @param store The window's store
 * @param caught The error as it was caught, with what its caller passed beside it
 * @returns The report's reference code, which the user can quote; `undefined` when the error is
 * in no report (yet)
 */
export function captureTelemetryReport(
  store: ITelemetryStore,
  caught: ITelemetryCaughtError
): string | undefined {
  if (!TELEMETRY_DIAGNOSTICS_ENABLED || store.reportsStopped) return undefined
  if (isTelemetryLevelClosed(store, TELEMETRY_DIAGNOSTICS_LEVEL)) return undefined
  if (!store.decision) {
    if (store.caughtErrors.length < MAX_REPORT_ENTRIES) store.caughtErrors.push(caught)
    return undefined
  }
  try {
    return buildTelemetryReport(store, caught)
  } catch {
    // An error whose properties cannot be read is in no report: it is still counted.
    return undefined
  }
}

/**
 * Builds the reports of the errors caught while the decision was pending, now that it is made:
 * at level 4 they are read, below it they are dropped unread.
 *
 * @param store The window's store
 */
export function settleCaughtErrors(store: ITelemetryStore): void {
  const caught = store.caughtErrors
  store.caughtErrors = []
  caught.forEach((error) => captureTelemetryReport(store, error))
}

/**
 * Keeps a usage event as a breadcrumb for the reports (level 4): the last twenty, in memory. None
 * is kept while level 4 is off in the release, below level 4, or once reports are stopped.
 *
 * @param store The window's store
 * @param component The component that counted the event
 * @param event The event
 * @param variant The event's variant
 */
export function recordTelemetryCrumb(
  store: ITelemetryStore,
  component: TelemetryComponent,
  event: TelemetryEvent,
  variant?: TelemetryVariant
): void {
  if (!TELEMETRY_DIAGNOSTICS_ENABLED || store.reportsStopped) return
  if (isTelemetryLevelClosed(store, TELEMETRY_DIAGNOSTICS_LEVEL)) return
  const crumb: ITelemetryCrumb = { at: Date.now(), c: component, e: event }
  if (variant != null) crumb.v = variant
  store.crumbs.push(crumb)
  if (store.crumbs.length > MAX_REPORT_ITEMS.crumbs) store.crumbs.shift()
}

/**
 * Takes the reports waiting for a flush out of the store, oldest first, each with its site's
 * type. A report does not wait for the type, as usage does: a lookup that fails never answers, and
 * a report matters most where reads fail. A site whose type is not known is sent as `other`; its
 * URL is in the report.
 *
 * @param store The window's store
 */
export function takeTelemetryReports(store: ITelemetryStore): ITelemetryReport[] {
  const reports = Object.keys(store.reports).map((fingerprint) => {
    const { report, siteId } = store.reports[fingerprint]
    const s = store.siteTypes[siteId] ?? report.site.s
    return { ...report, site: { ...report.site, s } }
  })
  store.reports = {}
  return reports
}

/**
 * Stops reports for the rest of the page load, when Assist has answered that it drops them
 * (`TELEMETRY_REPORTS_DROPPED_STATUS`): what waits is dropped, and nothing more is collected.
 *
 * @param store The window's store
 */
export function stopTelemetryReports(store: ITelemetryStore): void {
  store.reportsStopped = true
  store.reports = {}
  store.caughtErrors = []
  store.crumbs = []
}

/** A report's size in a batch: the bytes of its JSON. */
function bytesOf(report: ITelemetryReport): number {
  return utf8ByteLength(JSON.stringify(report))
}

/**
 * The steps that shorten a report too large for a batch of its own, in their order: the causes'
 * stacks, the log, the component stack, the breadcrumbs, the stack, the causes, and last the
 * message, cut to 200 characters.
 */
const SHRINK_STEPS: Array<(report: ITelemetryReport) => ITelemetryReport> = [
  (report) =>
    report.error.causes
      ? {
          ...report,
          error: {
            ...report.error,
            causes: report.error.causes.map((cause) => without(cause, 'stack'))
          }
        }
      : report,
  (report) => without(report, 'log'),
  (report) => ({ ...report, error: without(report.error, 'componentStack') }),
  (report) => without(report, 'crumbs'),
  (report) => ({ ...report, error: without(report.error, 'stack') }),
  (report) => ({ ...report, error: without(report.error, 'causes') }),
  (report) => ({
    ...report,
    error: {
      ...report.error,
      message: scrubTelemetryText(report.error.message, SHRUNK_MESSAGE_LENGTH)
    }
  })
]

/**
 * The report as it fits in `maxBytes`: shortened step by step (`SHRINK_STEPS`) until its JSON
 * fits, or `undefined` when it does not fit even then. The contract's lengths add up to more than
 * a batch can carry.
 *
 * @param report The report
 * @param maxBytes The most bytes its JSON may take
 */
export function shrinkTelemetryReport(
  report: ITelemetryReport,
  maxBytes: number
): ITelemetryReport | undefined {
  let shrunk = report
  for (const step of SHRINK_STEPS) {
    if (bytesOf(shrunk) <= maxBytes) return shrunk
    shrunk = step(shrunk)
  }
  return bytesOf(shrunk) <= maxBytes ? shrunk : undefined
}
