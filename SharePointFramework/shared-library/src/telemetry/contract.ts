/**
 * The usage statistics contract between Prosjektportalen 365 and Assist, schema 1: every value a
 * batch may hold. Data only, with no imports, so Assist keeps a verbatim copy of this file. A new
 * field, event or value changes this file, Assist's copy and the golden fixtures
 * (`__fixtures__/usage-batch-v1.json`, and `usage-batch-v1-level4.json` for level 4) in the same
 * change.
 */

/** The contract's schema version. A new version also gets a new window global (`store.ts`). */
export const TELEMETRY_SCHEMA = 1

/** The one endpoint usage batches are posted to. There is no override. */
export const USAGE_TELEMETRY_URL = 'https://assist.prosjektportalen.no/api/telemetry/usage'

/** A request's body is split so that it stays at or under this many bytes. */
export const MAX_BATCH_BYTES = 15000

/** The least time between two sends that are not urgent. */
export const MIN_SEND_INTERVAL_MS = 60000

/** The most requests one window sends, as a guard against a runaway loop. */
export const MAX_SENDS_PER_WINDOW = 500

/** How long a gate decision is used before the settings are read again. */
export const GATE_MAX_AGE_MS = 3600000

/** The most `usage` entries in one batch. */
export const MAX_USAGE_ENTRIES = 200

/** The most `errors` entries in one batch. */
export const MAX_ERROR_ENTRIES = 100

/** The most `timings` entries in one batch. */
export const MAX_TIMING_ENTRIES = 100

/** The most `sites` entries in one batch. */
export const MAX_SITE_ENTRIES = 50

/** The highest count (`n`, and each timing bucket) an entry carries. */
export const MAX_ENTRY_COUNT = 10000

/** The highest number of projects, programs or parent projects a heartbeat carries. */
export const MAX_HEARTBEAT_COUNT = 100000

/** The most `reports` in one batch, and the most one page load sends in all (level 4). */
export const MAX_REPORT_ENTRIES = 10

/** The most characters of each text in a report, after scrubbing (level 4). */
export const MAX_REPORT_LENGTHS = {
  name: 100,
  message: 1000,
  stack: 4000,
  componentStack: 2000,
  causeStack: 1500,
  logLine: 200,
  url: 512
} as const

/** The most causes, log lines, breadcrumbs and bundle versions in a report (level 4). */
export const MAX_REPORT_ITEMS = { causes: 3, log: 30, crumbs: 20, bundles: 6 } as const

/** How long before an error a breadcrumb may lie, in milliseconds (level 4). */
export const MAX_REPORT_CRUMB_AGE_MS = 600000

/** The lowest and highest time zone offset a report may give, in minutes from UTC (level 4). */
export const TELEMETRY_TIMEZONE_OFFSETS = { min: -720, max: 840 } as const

/**
 * The status Assist answers with when it stored a batch's counts and dropped its reports, because
 * the team has switched reports off for all hosts or for this one. A browser that gets it attaches
 * no more reports from that page load (level 4).
 */
export const TELEMETRY_REPORTS_DROPPED_STATUS = 202

/**
 * The levels of the setting `UsageStatisticsLevel`: off, basic, standard, extended and
 * diagnostics.
 */
export const TELEMETRY_LEVELS = [0, 1, 2, 3, 4] as const

/** The level that sends diagnostic reports: what level 3 sends, and the errors' text and context. */
export const TELEMETRY_DIAGNOSTICS_LEVEL = 4

/**
 * Whether level 4 is on in this release. While it is false, the value `4` is as invalid as any
 * value outside the levels, and no report is sent. It turns true only when the legal checks L7 to
 * L13 are signed (`docs/plans/usage-logging-level-4.md`, N15).
 */
export const TELEMETRY_DIAGNOSTICS_ENABLED: boolean = false

/**
 * Whether a report carries `env`, the coarse facts read from the browser (level 4). The legal
 * check L9 decides: false leaves `env` out, and nothing is read from the browser for a report.
 */
export const TELEMETRY_REPORT_ENVIRONMENT_ENABLED: boolean = true

/** The aliases of the web parts, as in `channels/main.json`. */
export const TELEMETRY_WEB_PARTS = [
  'LatestProjectsWebPart',
  'PortfolioAggregationWebPart',
  'PortfolioOverviewWebPart',
  'ProjectListWebPart',
  'PortfolioTimelineWebPart',
  'ResourceAllocationWebPart',
  'IdeaModuleWebPart',
  'ProjectCardWebPart',
  'ProgramAdministrationWebpart',
  'ProgramAggregationWebPart',
  'ProgramProjectOverviewWebPart',
  'ProgramTimelineWebPart',
  'OpportunityMatrixWebPart',
  'ProjectInformationWebPart',
  'ProjectPhasesWebPart',
  'ProjectStatusWebPart',
  'ProjectTimelineWebPart',
  'RiskMatrixWebPart',
  'ProjectNewsWebPart',
  'DynamicListWebPart'
] as const

/** The aliases of the extensions, as in `channels/main.json`, without `ProjectUpgrade`. */
export const TELEMETRY_EXTENSIONS = [
  'Footer',
  'IdeaProcessing',
  'IdeaProjectData',
  'IdeaRegistration',
  'TemplatePackageCatalog',
  'ProjectSetup',
  'RiskActionPlanner',
  'TemplateSelectorCommand'
] as const

/** Every component (`c`) an entry may name. */
export const TELEMETRY_COMPONENTS = [...TELEMETRY_WEB_PARTS, ...TELEMETRY_EXTENSIONS] as const

/** The kinds of site (`s`) usage is counted on. */
export const TELEMETRY_SITE_TYPES = ['hub', 'project', 'program', 'parent', 'other'] as const

/**
 * The usage events (`e`), each with the components that may count it, its variants (`v`) and the
 * first release that emits it (`since`; `null` while an event is only reserved).
 */
export const TELEMETRY_EVENTS = {
  loaded: { components: TELEMETRY_WEB_PARTS, variants: [], since: '1.15.0' },
  'page.viewed': { components: ['Footer'], variants: [], since: '1.15.0' },
  'setup.completed': {
    components: ['ProjectSetup'],
    variants: ['new', 'rerun', 'parent'],
    since: '1.15.0'
  },
  'setup.aborted': { components: ['ProjectSetup'], variants: [], since: '1.15.0' },
  'setup.failed': { components: ['ProjectSetup'], variants: [], since: '1.15.0' },
  'statusReport.created': { components: ['ProjectStatusWebPart'], variants: [], since: '1.15.0' },
  'statusReport.published': { components: ['ProjectStatusWebPart'], variants: [], since: '1.15.0' },
  'statusReport.edited': { components: ['ProjectStatusWebPart'], variants: [], since: '1.15.0' },
  'statusReport.deleted': { components: ['ProjectStatusWebPart'], variants: [], since: '1.15.0' },
  'phase.changed': { components: ['ProjectPhasesWebPart'], variants: [], since: '1.15.0' },
  'properties.edited': { components: ['ProjectInformationWebPart'], variants: [], since: '1.15.0' },
  'excel.exported': {
    components: [
      'PortfolioOverviewWebPart',
      'PortfolioAggregationWebPart',
      'ProgramProjectOverviewWebPart',
      'ProgramAggregationWebPart',
      'DynamicListWebPart'
    ],
    variants: [],
    since: '1.15.0'
  },
  'timelineItem.opened': {
    components: ['PortfolioTimelineWebPart', 'ProjectTimelineWebPart', 'ProgramTimelineWebPart'],
    variants: [],
    since: '1.15.0'
  },
  'catalog.opened': { components: ['TemplatePackageCatalog'], variants: [], since: '1.15.0' },
  'assistant.opened': { components: ['Footer'], variants: [], since: '1.15.0' },
  'help.opened': { components: ['Footer'], variants: [], since: '1.15.0' },
  'news.created': { components: ['ProjectNewsWebPart'], variants: [], since: '1.15.0' },
  'postAction.toggled': {
    components: ['RiskMatrixWebPart', 'OpportunityMatrixWebPart'],
    variants: [],
    since: '1.15.0'
  },
  'view.switched': {
    components: ['PortfolioOverviewWebPart', 'ProgramProjectOverviewWebPart'],
    variants: [],
    since: '1.15.0'
  },
  'view.saved': {
    components: ['PortfolioOverviewWebPart', 'ProgramProjectOverviewWebPart'],
    variants: [],
    since: '1.15.0'
  },
  'portfolio.switched': { components: ['PortfolioOverviewWebPart'], variants: [], since: '1.15.0' },
  'dataSource.switched': {
    components: ['PortfolioAggregationWebPart', 'ProgramAggregationWebPart'],
    variants: [],
    since: '1.15.0'
  },
  'layout.toggled': {
    components: ['PortfolioAggregationWebPart', 'ProgramAggregationWebPart'],
    variants: [],
    since: '1.15.0'
  },
  'viewAll.toggled': { components: ['LatestProjectsWebPart'], variants: [], since: '1.15.0' },
  'tab.switched': { components: ['ProjectListWebPart'], variants: [], since: '1.15.0' },
  'documentTemplates.copied': {
    components: ['TemplateSelectorCommand'],
    variants: [],
    since: '1.15.0'
  },
  'riskAction.created': { components: ['RiskActionPlanner'], variants: [], since: '1.15.0' },
  'idea.recommended': {
    components: ['IdeaRegistration'],
    variants: ['approve', 'consider', 'reject', 'other'],
    since: '1.15.0'
  },
  'idea.decided': {
    components: ['IdeaProcessing'],
    variants: ['approve', 'consider', 'reject', 'other'],
    since: '1.15.0'
  },
  'idea.projectDataCreated': { components: ['IdeaProjectData'], variants: [], since: '1.15.0' },
  'childProjects.added': {
    components: ['ProgramAdministrationWebpart'],
    variants: [],
    since: '1.15.0'
  },
  'childProjects.removed': {
    components: ['ProgramAdministrationWebpart'],
    variants: [],
    since: '1.15.0'
  }
} as const

/** The error codes (`code`) of level 3. They come from an HTTP status or our own error types. */
export const TELEMETRY_ERROR_CODES = [
  'permission_denied',
  'not_found',
  'throttled',
  'server_error',
  'timeout',
  'network',
  'render_failed',
  'provisioning_failed',
  'unknown'
] as const

/** The HTTP statuses (`http`) an error entry may carry. Any other status is left out. */
export const TELEMETRY_HTTP_STATUSES = [
  0, 400, 401, 403, 404, 409, 412, 429, 500, 502, 503, 504
] as const

/** The timing metrics (`m`) emitted today. */
export const TELEMETRY_TIMING_METRICS = ['init'] as const

/** Timing metrics Assist accepts and no release emits yet. */
export const TELEMETRY_RESERVED_TIMING_METRICS = ['firstRender', 'dataLoad'] as const

/**
 * The lower bound in milliseconds of each of the seven timing buckets (`h`): 0-249, 250-499,
 * 500-999, 1000-1999, 2000-3999, 4000-7999 and 8000 or more. No raw duration is sent.
 */
export const TELEMETRY_TIMING_BUCKETS = [0, 250, 500, 1000, 2000, 4000, 8000] as const

/** The release channels a heartbeat may name. */
export const TELEMETRY_CHANNELS = ['main', 'test', 'i18n', 'kurs', 'unknown'] as const

/**
 * The hub languages a heartbeat may name: the hub web's, never a user's. A report (level 4) names
 * the site's language and the user's SharePoint language with the same values.
 */
export const TELEMETRY_HUB_LANGUAGES = ['nb-NO', 'en-US', 'other'] as const

/** The kinds of page a report names (`page.kind`, level 4). */
export const TELEMETRY_PAGE_KINDS = ['sitePage', 'listView', 'form', 'system', 'other'] as const

/** The user's role class on the site a report comes from (`ctx.role`): never who the user is. */
export const TELEMETRY_ROLES = ['admin', 'owner', 'member', 'visitor', 'guest'] as const

/** Where the page runs (`ctx.shell`, level 4). */
export const TELEMETRY_SHELLS = ['browser', 'teams'] as const

/** The browser families a report may name (`env.browser`, level 4). */
export const TELEMETRY_BROWSERS = ['edge', 'chrome', 'firefox', 'safari', 'other'] as const

/** The operating system families a report may name (`env.os`, level 4). */
export const TELEMETRY_OPERATING_SYSTEMS = [
  'windows',
  'macos',
  'ios',
  'android',
  'linux',
  'other'
] as const

/**
 * The window size classes (`env.viewport`, level 4), by the window's width in pixels from these
 * lower bounds: under 640, under 1024, and wider.
 */
export const TELEMETRY_VIEWPORTS = ['small', 'medium', 'large'] as const

/** The lower bound in pixels of each window size class. */
export const TELEMETRY_VIEWPORT_BOUNDS = [0, 640, 1024] as const

/** The HTTP methods a report may name for the request SharePoint refused (`sp.method`). */
export const TELEMETRY_HTTP_METHODS = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'MERGE',
  'DELETE',
  'other'
] as const

/** The field names of a batch and of each kind of entry, in the order they are written. */
export const TELEMETRY_FIELDS = {
  envelope: [
    'schema',
    'batchId',
    'host',
    'tenantId',
    'hubUrl',
    'level',
    'appVersion',
    'heartbeat',
    'usage',
    'sites',
    'errors',
    'timings',
    'pageId',
    'reports'
  ],
  heartbeat: [
    'channel',
    'templateVersion',
    'hubLanguage',
    'projects',
    'programs',
    'parentProjects',
    'catalog'
  ],
  usage: ['c', 'e', 's', 'v', 'n'],
  sites: ['h', 's'],
  errors: ['c', 'code', 'http', 'n'],
  timings: ['c', 'm', 'h']
} as const

/**
 * The field names of a report and of each object in it, in the order they are written (level 4).
 * `pageId` and `reports` are in a batch at level 4 only: Assist answers 400 to either below it.
 */
export const TELEMETRY_REPORT_FIELDS = {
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
} as const

/** The patterns of the envelope's texts. */
export const TELEMETRY_PATTERNS = {
  /** `host`: a SharePoint Online host, at most 128 characters. */
  host: /^[a-z0-9-]+\.sharepoint\.com$/,
  /** `tenantId` and `batchId`: a lowercase GUID. */
  guid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  /** The path of `hubUrl`, after `https://<host>`: empty, or one segment under sites or teams. */
  hubPath: /^(\/(sites|teams)\/[^/?#\s]+)?$/,
  /** `appVersion` and `templateVersion`: a three-part version. */
  version: /^\d{1,3}\.\d{1,3}\.\d{1,3}$/,
  /** `h` of a `sites` entry: the first 16 hex characters of the site hash. */
  siteHash: /^[0-9a-f]{16}$/,
  /** `at` of a report: the browser's time of the error in UTC, to the second (level 4). */
  reportTime: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/
} as const

/**
 * The rules every text of a report is scrubbed with, in this order, in the browser before it is
 * sent and in Assist before it is stored (level 4, N10). Each rule replaces what its pattern
 * matches. Names in running text cannot be recognised and stay. The patterns are global: use them
 * with `replace` only, never with `test`, which would carry `lastIndex` from one text to the next.
 */
export const TELEMETRY_SCRUB_RULES = [
  {
    name: 'jwt',
    pattern: /eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}/g,
    replacement: '[token]'
  },
  { name: 'bearer', pattern: /\b(Bearer)\s+[A-Za-z0-9._~+/=-]{8,}/gi, replacement: '$1 [token]' },
  {
    name: 'digest',
    pattern: /0x[0-9A-Fa-f]{32,}(?:,\d{1,2} [A-Za-z]{3} \d{4} \d{2}:\d{2}:\d{2} [-+]\d{4})?/g,
    replacement: '[digest]'
  },
  {
    name: 'cookieHeader',
    pattern: /\b(Set-Cookie|Cookie):[^\r\n]*/gi,
    replacement: '$1: [cookie]'
  },
  {
    name: 'authCookie',
    pattern: /\b(FedAuth|rtFa|SPOIDCRL|ESTSAUTH[A-Z]*)=[^;\s"']+/gi,
    replacement: '$1=[cookie]'
  },
  {
    name: 'secret',
    pattern:
      /\b(access_token|refresh_token|id_token|client_secret|password|pwd)(["']?\s*[:=]\s*["']?)[^\s"'&,;}]+/gi,
    replacement: '$1$2[secret]'
  },
  {
    name: 'claimsLogin',
    pattern: /i:0#\.[a-z]\|membership\|[^\s"'<>(),;]+/gi,
    replacement: '[login]'
  },
  {
    name: 'email',
    pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g,
    replacement: '[email]'
  },
  { name: 'queryValue', pattern: /([?&][^=&#\s"'?]+=)[^&#\s"']*/g, replacement: '$1[value]' },
  { name: 'opaque', pattern: /[A-Za-z0-9+]{48,}={0,2}/g, replacement: '[long]' }
] as const

/** The most characters of `host`. */
export const MAX_HOST_LENGTH = 128

/** The most characters of `hubUrl`. */
export const MAX_HUB_URL_LENGTH = 512

export type TelemetryLevel = (typeof TELEMETRY_LEVELS)[number]
export type TelemetryComponent = (typeof TELEMETRY_COMPONENTS)[number]
export type TelemetrySiteType = (typeof TELEMETRY_SITE_TYPES)[number]
export type TelemetryEvent = keyof typeof TELEMETRY_EVENTS
/** The components that may count one event. */
export type TelemetryEventComponent<E extends TelemetryEvent = TelemetryEvent> =
  (typeof TELEMETRY_EVENTS)[E]['components'][number]
/** The variants of one event; `never` for an event without variants. */
export type TelemetryVariant<E extends TelemetryEvent = TelemetryEvent> =
  (typeof TELEMETRY_EVENTS)[E]['variants'][number]
export type TelemetryErrorCode = (typeof TELEMETRY_ERROR_CODES)[number]
export type TelemetryHttpStatus = (typeof TELEMETRY_HTTP_STATUSES)[number]
export type TelemetryTimingMetric = (typeof TELEMETRY_TIMING_METRICS)[number]
export type TelemetryChannel = (typeof TELEMETRY_CHANNELS)[number]
export type TelemetryHubLanguage = (typeof TELEMETRY_HUB_LANGUAGES)[number]
export type TelemetryPageKind = (typeof TELEMETRY_PAGE_KINDS)[number]
export type TelemetryRole = (typeof TELEMETRY_ROLES)[number]
export type TelemetryShell = (typeof TELEMETRY_SHELLS)[number]
export type TelemetryBrowser = (typeof TELEMETRY_BROWSERS)[number]
export type TelemetryOperatingSystem = (typeof TELEMETRY_OPERATING_SYSTEMS)[number]
export type TelemetryViewport = (typeof TELEMETRY_VIEWPORTS)[number]
export type TelemetryHttpMethod = (typeof TELEMETRY_HTTP_METHODS)[number]

/** Level 1: the hub's installation facts, sent from a hub page by a user who manages the hub. */
export interface ITelemetryHeartbeat {
  channel: TelemetryChannel
  templateVersion?: string
  hubLanguage: TelemetryHubLanguage
  projects?: number
  programs?: number
  parentProjects?: number
  /** Whether the gate allows catalog events. */
  catalog: boolean
}

/** Level 2: how many times a component counted an event on a kind of site. */
export interface ITelemetryUsageEntry {
  c: TelemetryComponent
  e: TelemetryEvent
  s: TelemetrySiteType
  v?: TelemetryVariant
  n: number
}

/** Level 2: a site in use, as its monthly hash and its kind. */
export interface ITelemetrySiteEntry {
  h: string
  s: TelemetrySiteType
}

/** Level 3: how many times a component met an error code. */
export interface ITelemetryErrorEntry {
  c: TelemetryComponent
  code: TelemetryErrorCode
  http?: TelemetryHttpStatus
  n: number
}

/** Level 3: a component's durations for a metric, counted in the seven buckets. */
export interface ITelemetryTimingEntry {
  c: TelemetryComponent
  m: TelemetryTimingMetric
  h: number[]
}

/** Level 4: an error as it was thrown, or one it was made from. Every text is scrubbed. */
export interface ITelemetryReportCause {
  name: string
  message: string
  stack?: string
}

/** Level 4: the error of a report, with React's component stack and up to three causes. */
export interface ITelemetryReportError extends ITelemetryReportCause {
  componentStack?: string
  causes?: ITelemetryReportCause[]
}

/**
 * Level 4: the site an error happened on, as its type (`other` while the type is not known) and
 * its web's URL without a query.
 */
export interface ITelemetryReportSite {
  s: TelemetrySiteType
  url: string
}

/** Level 4: the page an error happened on, as its kind and its path without query or fragment. */
export interface ITelemetryReportPage {
  kind: TelemetryPageKind
  path: string
}

/** Level 4: SharePoint's answer to the request that failed. The path keeps no query values. */
export interface ITelemetryReportSharePoint {
  status: number
  /** SharePoint's request id (`sprequestguid`), a GUID */
  requestId?: string
  method?: TelemetryHttpMethod
  path?: string
}

/** Level 4: one of the user's last actions before the error, as an event of the contract. */
export interface ITelemetryReportCrumb {
  /** How long before the error it happened, in milliseconds */
  t: number
  c: TelemetryComponent
  e: TelemetryEvent
  v?: TelemetryVariant
}

/** Level 4: the page's context, read from SharePoint's page context. Never who the user is. */
export interface ITelemetryReportContext {
  role: TelemetryRole
  /** The versions of the bundles on the page */
  bundles: string[]
  uiLang: TelemetryHubLanguage
  siteLang: TelemetryHubLanguage
  /** The site's time zone, in minutes from UTC */
  siteTz?: number
  shell: TelemetryShell
}

/** Level 4: the browser, coarsely, read from the device. Left out unless L9 allows it. */
export interface ITelemetryReportEnvironment {
  browser: TelemetryBrowser
  /** The browser's major version, 0 when it is not known */
  browserMajor: number
  os: TelemetryOperatingSystem
  viewport: TelemetryViewport
  /** The browser's time zone, in minutes from UTC */
  tz: number
}

/**
 * Level 4: one error in one page load, with what it said and where it happened. The first eight
 * characters of its id are the reference code the user sees with the error.
 */
export interface ITelemetryReport {
  id: string
  at: string
  c: TelemetryComponent
  code: TelemetryErrorCode
  http?: TelemetryHttpStatus
  /** How many times the same error occurred in the page load */
  n: number
  site: ITelemetryReportSite
  page: ITelemetryReportPage
  error: ITelemetryReportError
  sp?: ITelemetryReportSharePoint
  /** The provisioning engine's warnings and errors, from ProjectSetup only */
  log?: string[]
  crumbs?: ITelemetryReportCrumb[]
  ctx?: ITelemetryReportContext
  env?: ITelemetryReportEnvironment
}

/**
 * One batch as it is posted. It carries at least one of heartbeat, usage, errors, timings and
 * reports; `pageId` and `reports` only at level 4.
 */
export interface ITelemetryBatch {
  schema: typeof TELEMETRY_SCHEMA
  batchId: string
  host: string
  tenantId?: string
  hubUrl: string
  level: Exclude<TelemetryLevel, 0>
  appVersion: string
  heartbeat?: ITelemetryHeartbeat
  usage?: ITelemetryUsageEntry[]
  sites?: ITelemetrySiteEntry[]
  errors?: ITelemetryErrorEntry[]
  timings?: ITelemetryTimingEntry[]
  /** A random id for the page load, which ties its reports together. Never stored. */
  pageId?: string
  reports?: ITelemetryReport[]
}
