import { find } from '@microsoft/sp-lodash-subset'
import { AssignFrom, dateAdd, PnPClientStorage, stringIsNullOrEmpty } from '@pnp/core'
import { ConsoleListener, Logger, LogLevel } from '@pnp/logging'
import { IFolder } from '@pnp/sp/folders'
import { ICamlQuery, IList } from '@pnp/sp/lists'
import '@pnp/sp/presets/all'
import { Site, spfi, SPFI } from '@pnp/sp/presets/all'
import { PermissionKind } from '@pnp/sp/security'
import { IWeb, Web } from '@pnp/sp/webs'
import { merge } from 'lodash'
import resource from 'SharedResources'
import strings from 'SharedLibraryStrings'
import initJsom, { ExecuteJsomQuery as executeQuery } from 'spfx-jsom'
import _ from 'underscore'
import { createSpfiInstance, DefaultCaching, getItemFieldValues } from '../../data'
import { ISPContentType } from '../../interfaces'
import {
  DataSource,
  IProjectTemplateSPItem,
  ItemFieldValues,
  PortfolioOverviewView,
  ProjectAdminRole,
  ProjectColumn,
  ProjectColumnConfig,
  ProjectContentColumn,
  ProjectTemplate,
  SectionModel,
  SPDataSourceItem,
  SPField,
  SPPortfolioOverviewViewItem,
  SPProjectAdminRoleItem,
  SPProjectColumnConfigItem,
  SPProjectColumnItem,
  SPProjectContentColumnItem,
  StatusReport,
  StatusReportAttachment
} from '../../models'
import {
  getClassProperties,
  isHubSite,
  isSameDataSourceCategory,
  isUnauthorizedError,
  makeUrlAbsolute,
  transformFieldXml,
  format,
  tryParseJson
} from '../../util'
import { httpStatusOf } from '../../telemetry/errorCode'
import { toUsageSnapshot } from '../../telemetry/heartbeat'
import { TelemetryResolvedSiteType } from '../../telemetry/siteInfo'
import { readSiteType } from '../../telemetry/siteType'
import { normalizeGuid, TelemetryUsageSnapshot } from '../../telemetry/validate'
import { DataService } from '../DataService'
import {
  isBuiltOnContentType,
  isListContentTypeOf
} from '../ShieldedProjectService/contentTypeLineage'
import {
  getSiteColumnSchema,
  IListFieldSchema,
  isHiddenByContentType
} from '../ShieldedProjectService/listFields'
import { findSiteColumn, getProjectPropertiesListSettings } from './projectPropertiesList'
import { hasHubId, resolveHubUrl } from './resolveHubUrl'
import { TAXONOMY_HIDDEN_LIST_TITLE, termNumbersOf, withTermNames } from './termNames'
import {
  GetStatusReportsOptions,
  IPortalDataServiceConfiguration,
  IProjectDetails,
  ISyncListReturnType,
  NoAccessToPortfolioError,
  PortalDataServiceDefaultConfiguration,
  PortalDataServiceList,
  SHIELDED_PROJECT_DATA_LISTS,
  SHIELDED_PROJECT_HUB_ONLY_LISTS,
  ShieldedProjectHubListError,
  ShieldedProjectState,
  ShieldedProjectUnresolvedError,
  SyncListParams
} from './types'
import { countFlagged, readItemCount, readNewestInstallation, readSiteFlags } from './usageQueries'

/**
 * Result of a list item update. PnPjs 4 resolves `item.update()` to this shape directly
 * (v3 wrapped it as `IItemUpdateResult.data`); the type itself is no longer exported.
 */
export interface IItemUpdateResultData {
  etag: string
}

/** A site column of the hub, as much of it as it takes to make a project site the same one. */
type HubSiteColumn = Pick<IListFieldSchema, 'InternalName' | 'SchemaXml'>

/** What the hub answered `_probeHubAccess`. */
interface IHubAccessProbe {
  /** Whether the user may read `Globale innstillinger` */
  hasAccess: boolean
  /** The HTTP status of the refusal, when the hub refused with one */
  status?: number
}

/**
 * The answer to `_probeHubAccess` per hub URL for this page load: whether the user may read
 * `Globale innstillinger`. Shared by the instances the web parts configure, so the hub is asked
 * once per page load, and asked again on the next one, after access may have been taken away.
 */
const hubAccessProbes = new Map<string, Promise<IHubAccessProbe>>()

/**
 * Reads and updates hub configuration and project data with access-aware fallbacks.
 */
export class PortalDataService extends DataService<IPortalDataServiceConfiguration> {
  private _sp: SPFI
  private _spPortal: SPFI
  public web: IWeb
  public url: string
  public hubSiteId: string

  /**
   * Whether the portal data service has access to the hub site. Set to `false` when the site has
   * no hub, when the hub's URL cannot be found, or when the hub denies access to `Globale
   * innstillinger`, the list everyone with any access to the hub reads (e.g. external users
   * outside the group «Minimum lesetilganger på hub»).
   */
  public isAvailable: boolean = true

  /**
   * The HTTP status of the answer that took the hub out of reach: 401 or 403 when the hub denied
   * access to `Globale innstillinger`, or the status of a lookup of the hub that failed. It is
   * `undefined` while the hub is available, and when nothing answered with a status (the site has
   * no hub, or the hub's URL was not found).
   *
   * The service swallows that answer, so a consumer that throws its own error for a hub out of
   * reach has nothing to tell why. Given this status (`errorWithStatus`), the error is counted by
   * usage statistics as what it was, denied permission, and the user sees the same text.
   */
  public unavailableStatus?: number

  /**
   * Takes the hub as out of reach, and keeps the HTTP status of the answer that says so.
   *
   * @param status The HTTP status of that answer, when it had one
   */
  private _markUnavailable(status?: number): void {
    this.isAvailable = false
    this.unavailableStatus = status
  }

  /**
   * Hub lists that denied the current user access while the hub itself is available, such as the
   * lists with data about all projects for a member of «Minimum lesetilganger på hub». They are not
   * asked again.
   */
  private _deniedLists = new Set<PortalDataServiceList>()

  /**
   * Where the current site keeps its project data. Settled by `configure` on a project site; a
   * shielded project reads and writes its status reports on its own site, never on the hub.
   */
  public shieldedProjectState: ShieldedProjectState = 'none'

  /**
   * Whether the current site is a shielded project, or might be one because the check failed.
   * Either way, nothing about the project is written to the hub.
   */
  public get isShieldedProject(): boolean {
    return this.shieldedProjectState !== 'none'
  }

  /**
   * Whether the list can be read. A list with project data is read on the project site for a
   * shielded project, and not at all while that is unresolved; any other list is read on the hub
   * when the hub is available and the list has not denied access.
   */
  public isListAvailable(list: PortalDataServiceList): boolean {
    if (SHIELDED_PROJECT_DATA_LISTS.includes(list)) {
      if (this.shieldedProjectState === 'shielded') return true
      if (this.shieldedProjectState === 'unresolved') return false
    }
    return this.isAvailable && !this._deniedLists.has(list)
  }

  /**
   * Whether the page is on the hub itself.
   */
  private get _isOnHubSite(): boolean {
    const pageContext = this._configuration?.spfxContext?.pageContext
    return (
      !!pageContext?.legacyPageContext?.siteId &&
      !stringIsNullOrEmpty(pageContext.legacyPageContext.hubSiteId) &&
      isHubSite(pageContext)
    )
  }

  /**
   * Settles `isAvailable` for a page on another site than the hub (`_probeHubAccess`). On the hub
   * itself the user reads the hub: a list a group there may not read, such as `Globale
   * innstillinger` for a customer's own group, is only marked as denied when it is asked for.
   */
  private async _settleHubAccess(): Promise<void> {
    if (!this.isAvailable || this._isOnHubSite) return
    await this._probeHubAccess()
  }

  /**
   * Settles `isAvailable` before the first list a web part asks for: a user without access to the
   * hub is denied `Globale innstillinger`, a member of «Minimum lesetilganger på hub» is not. Not
   * cached across page loads like the settings themselves (`getGlobalSettings`), which would leave
   * a user whose access was taken away taken as having it for as long as the cache lasts.
   */
  private async _probeHubAccess(): Promise<void> {
    let probe = hubAccessProbes.get(this.url)
    if (!probe) {
      probe = this._getList('GLOBAL_SETTINGS')
        .items.select('Id')
        .top(1)()
        .then(
          () => ({ hasAccess: true }),
          // Only denied access takes the hub out of reach; another error leaves it to the lists.
          (error) => ({ hasAccess: !isUnauthorizedError(error), status: httpStatusOf(error) })
        )
      hubAccessProbes.set(this.url, probe)
    }
    const { hasAccess, status } = await probe
    if (hasAccess) return
    Logger.write(
      '(PortalDataService) (_probeHubAccess) Hub access denied. Marking portal as unavailable.',
      LogLevel.Warning
    )
    this._markUnavailable(status)
  }

  /**
   * The web that holds the project's data: the project site for a shielded project, otherwise the
   * hub. Throws while it is unresolved whether the project is shielded.
   */
  public getProjectDataWeb(): IWeb {
    return this._webFor('PROJECT_STATUS')
  }

  /**
   * Handles a denied access to the hub. A denied `Globale innstillinger` (or a call that names
   * no list) makes the hub unavailable; another list is only marked as denied, so the hub's other
   * lists are still read.
   *
   * @param source Calling method, for the log
   * @param list The hub list the call read (optional)
   */
  private _handleAvailabilityError(error: any, source: string, list?: PortalDataServiceList): void {
    if (!isUnauthorizedError(error)) return
    // The list is on the project site, so its denial says nothing about the hub.
    if (list && this._isRoutedToProject(list)) return
    if (list && list !== 'GLOBAL_SETTINGS') {
      if (this._deniedLists.has(list)) return
      Logger.write(
        `(PortalDataService) (${source}) Access to the hub list ${list} denied. The list is not asked again.`,
        LogLevel.Warning
      )
      this._deniedLists.add(list)
      return
    }
    if (!this.isAvailable) return
    Logger.write(
      `(PortalDataService) (${source}) Hub access denied. Marking portal as unavailable.`,
      LogLevel.Warning
    )
    this._markUnavailable(httpStatusOf(error))
  }

  /**
   * Configure PortalDataService
   */
  public async configure(
    configuration: IPortalDataServiceConfiguration
  ): Promise<PortalDataService> {
    Logger.subscribe(ConsoleListener())
    Logger.activeLogLevel = configuration.activeLogLevel
    Logger.log({
      message: '(PortalDataService) (configure) Configuring PortalDataService',
      level: LogLevel.Info,
      data: _.pick(configuration, 'listNames', 'url')
    })
    super.onConfigureStart(merge({ ...PortalDataServiceDefaultConfiguration }, configuration))
    this._sp = createSpfiInstance(this._configuration.spfxContext)
    await this.onInit(configuration?.url)
    await this._resolveShieldedProject()
    await this._settleHubAccess()
    return super.onConfigured()
  }

  /**
   * Settles `shieldedProjectState` for the current site. A project site is shielded when it has its
   * own list for status reports, which the extension «Skjerming» adds. The hub itself, a configured
   * `url` and a site outside any hub keep `none`. A failed check gives `unresolved`, so a shielded
   * project is never taken for one that writes to the hub.
   */
  private async _resolveShieldedProject(): Promise<void> {
    const legacyPageContext = this._configuration.spfxContext?.pageContext?.legacyPageContext
    const siteId: string = legacyPageContext?.siteId ?? ''
    const hubSiteId: string = legacyPageContext?.hubSiteId ?? ''
    if (this._configuration.url || stringIsNullOrEmpty(hubSiteId)) return
    // On the hub itself: the site's ID comes in braces, `hubSiteId` without them.
    if (siteId.toLowerCase().indexOf(hubSiteId.toLowerCase()) !== -1) return
    const title = this._configuration.listNames.PROJECT_STATUS.replace(/'/g, "''")
    try {
      const lists = await this._sp.web.lists.filter(`Title eq '${title}'`).select('Id')()
      this.shieldedProjectState = lists.length > 0 ? 'shielded' : 'none'
    } catch (error) {
      Logger.write(
        `(PortalDataService) (_resolveShieldedProject) Could not determine whether the project is shielded. Project data is neither read nor written. Error: ${
          error?.message ?? error
        }`,
        LogLevel.Warning
      )
      this.shieldedProjectState = 'unresolved'
    }
  }

  /**
   * Initialize the `PortalDataService` instance. If the `url` parameter is
   * set, the instance will be initialized with the specified URL. If the
   * `url` parameter is not set, the instance will be initialized with the
   * URL from the hub site ID in the SPFx context.
   *
   * @param url URL (optional)
   * @param expire Expire date for the hub site ID (optional with default of 1 year)
   */
  private async onInit(url?: string, expire: Date = dateAdd(new Date(), 'year', 1)): Promise<void> {
    Logger.write(
      `(PortalDataService) (onInit) Initializing PortalDataService instance with URL ${url}`,
      LogLevel.Info
    )
    // Default `web` to the local web so `this.web.lists.getByTitle(...)` never
    // throws NPE downstream. Consumers that need to distinguish an unreachable
    // portal must check `isAvailable` — a fallback web means queries against
    // portfolio-only lists will 404 rather than crash the whole webpart.
    this.web = this._sp.web
    if (url) {
      this.url = url
      try {
        this._spPortal = spfi(this.url).using(AssignFrom(this._sp.web))
        this.web = this._spPortal.web
        this.hubSiteId = await new PnPClientStorage().local.getOrPut(
          `hubsite_${this.url.replace(/-/g, '')}_id`,
          async () => {
            const { PrimarySearchResults } = await this._sp.search({
              Querytext: `Path=${this.url} contentclass:STS_Site`,
              SelectProperties: ['SiteId', 'Path']
            })
            if (!PrimarySearchResults?.[0]) {
              throw NoAccessToPortfolioError(this.url)
            }
            return PrimarySearchResults[0].SiteId
          },
          expire
        )
      } catch (error) {
        Logger.write(
          `(PortalDataService) (onInit) Failed to resolve portfolio with URL ${
            this.url
          }. Marking portal as unavailable. Error: ${error?.message ?? error}`,
          LogLevel.Warning
        )
        this._markUnavailable(httpStatusOf(error))
      }
      return
    }
    try {
      const pageContext = this._configuration.spfxContext.pageContext
      this.hubSiteId = pageContext?.legacyPageContext?.hubSiteId || ''
      const storage = new PnPClientStorage().local
      if (!hasHubId(this.hubSiteId)) {
        // A site without a hub has none to look up. Before 1.15.1 it was looked up all the same,
        // search answered the empty id with any address, and that address was stored for a year
        // as the hub of every site without one.
        storage.delete('hubsite__url')
        Logger.write(
          '(PortalDataService) (onInit) The site has no hub. Marking portal as unavailable.',
          LogLevel.Info
        )
        this._markUnavailable()
        return
      }
      const key = `hubsite_${this.hubSiteId.replace(/-/g, '')}_url`
      const resolve = () =>
        resolveHubUrl({
          webUrl: pageContext.web.absoluteUrl,
          hubSiteId: this.hubSiteId,
          isHubSite: this._isOnHubSite,
          fetch: (input, init) => fetch(input, init),
          search: async (hubSiteId) => {
            const { PrimarySearchResults } = await this._sp.search({
              Querytext: `SiteId:${hubSiteId} contentclass:STS_Site`,
              SelectProperties: ['Path']
            })
            return PrimarySearchResults?.[0]?.Path ?? ''
          },
          log: (message) => Logger.write(`(PortalDataService) (onInit) ${message}`, LogLevel.Info)
        })
      this.url = await storage.getOrPut(key, resolve, expire)
      // Before 1.15.0 a failed search stored an empty URL for a year, which kept the hub out of
      // reach for that user also after they were given access: look it up again.
      if (stringIsNullOrEmpty(this.url)) {
        storage.delete(key)
        this.url = await storage.getOrPut(key, resolve, expire)
      }
    } catch (err) {
      Logger.write(
        `(PortalDataService) (onInit) Failed to resolve hub site URL. Marking portal as unavailable. Error: ${
          err?.message ?? err
        }`,
        LogLevel.Warning
      )
      this._markUnavailable(httpStatusOf(err))
      return
    }
    if (stringIsNullOrEmpty(this.url)) {
      Logger.write(
        '(PortalDataService) (onInit) Hub site URL is empty. Marking portal as unavailable.',
        LogLevel.Warning
      )
      this._markUnavailable()
      return
    }
    this._spPortal = spfi(this.url).using(AssignFrom(this._sp.web))
    this.web = this._spPortal.web
  }

  /**
   * Get parent projects from the projects list in the portfolio site, and the shielded programs
   * and parent projects search finds (`_getShieldedParentProjects`).
   *
   * @note Your model class specified in the constructor param should include
   * properties `childProjects` and `parentProjects` (arrays of strings which are web/project URLs).
   */
  public async getParentProjects<T>(
    webUrl: string,
    constructor: new (item: any, web: IWeb) => T
  ): Promise<T[]> {
    const shieldedParents = await this._getShieldedParentProjects(webUrl, constructor)
    if (!this.isListAvailable('PROJECTS')) return shieldedParents
    try {
      const childProjectItems = await this.getItems(
        this._configuration.listNames.PROJECTS,
        constructor,
        {
          ViewXml: `<View>
  <Query>
    <OrderBy>
      <FieldRef Name="ID" />
    </OrderBy>
    <Where>
      <Contains>
        <FieldRef Name="GtChildProjects" />
        <Value Type="Note">${webUrl}</Value>
      </Contains>
    </Where>
  </Query>
</View>`
        },
        []
      )

      const list = this._getList('PROJECTS')
      const [currentProject] = await list.items
        .filter(`GtSiteUrl eq '${webUrl}'`)
        .select('Id', 'GtParentProjects')()

      const uniqueProjects = new Map<string, T>()
      shieldedParents.forEach((p) => uniqueProjects.set(p['url'], p))

      childProjectItems
        .filter((p) => (p['childProjects'] ? p['childProjects'].includes(webUrl) : true))
        .forEach((p) => {
          if (p['url']) uniqueProjects.set(p['url'], p)
        })

      if (currentProject?.GtParentProjects) {
        let parentProjects: any[] = []
        if (Array.isArray(currentProject.GtParentProjects)) {
          parentProjects = currentProject.GtParentProjects
        } else {
          try {
            parentProjects = JSON.parse(currentProject.GtParentProjects || '[]')
          } catch (error) {
            Logger.write(
              `(PortalDataService) (getParentProjects) Failed to parse GtParentProjects JSON: ${
                error?.message ?? error
              }`,
              LogLevel.Warning
            )
            parentProjects = []
          }
        }

        for (const parentProject of parentProjects) {
          const parentUrl = parentProject.SPWebURL || parentProject.url
          const hubSiteUrl = parentProject.HubSiteUrl

          if (parentUrl && hubSiteUrl) {
            try {
              const parentHubSp = spfi(hubSiteUrl).using(AssignFrom(this._sp.web))
              const parentHubWeb = parentHubSp.web

              const parentProjectItems = await parentHubWeb.lists
                .getByTitle(this._configuration.listNames.PROJECTS)
                .items.filter(`GtSiteUrl eq '${parentUrl}'`)()

              parentProjectItems.forEach((item) => {
                const project = new constructor(item, parentHubWeb)
                if (project['url']) {
                  uniqueProjects.set(project['url'], project)
                }
              })
            } catch (error) {
              console.warn(`Failed to fetch parent project from ${hubSiteUrl}:`, error)
            }
          }
        }
      }

      return Array.from(uniqueProjects.values())
    } catch (error) {
      return shieldedParents
    }
  }

  /**
   * Shielded programs and parent projects that have the project as a child: they keep
   * `GtChildProjects` on their own site, so search finds them, trimmed to what the user may read.
   * Their properties item is on the project site itself, which tells them from the hub's entries.
   */
  private async _getShieldedParentProjects<T>(
    webUrl: string,
    constructor: new (item: any, web: IWeb) => T
  ): Promise<T[]> {
    try {
      const siteId = this._configuration.spfxContext.pageContext.site.id.toString()
      const { PrimarySearchResults } = await this._sp.search({
        Querytext: `ContentTypeId:0x0100805E9E4FEAAB4F0EABAB2600D30DB70C* (GtChildProjectsOWSMTXT:"${siteId}" OR GtChildProjectsOWSMTXT:"${webUrl}")`,
        RowLimit: 50,
        TrimDuplicates: false,
        SelectProperties: [
          'Title',
          'SPWebUrl',
          'SiteId',
          'GtSiteIdOWSTEXT',
          'GtChildProjectsOWSMTXT',
          'GtIsParentProjectOWSBOOL'
        ]
      })
      const normalize = (id: unknown) => `${id ?? ''}`.replace(/[{}]/g, '').toLowerCase()
      return (PrimarySearchResults as Record<string, any>[])
        .filter(
          (result) =>
            normalize(result.SiteId) === normalize(result.GtSiteIdOWSTEXT) &&
            `${result.GtChildProjectsOWSMTXT ?? ''}`.includes(siteId)
        )
        .map(
          (result) =>
            new constructor(
              {
                Title: result.Title,
                GtSiteUrl: result.SPWebUrl,
                GtChildProjects: result.GtChildProjectsOWSMTXT,
                GtIsParentProject: true
              },
              this._sp.web
            )
        )
    } catch (error) {
      Logger.write(
        `(PortalDataService) (getParentProjects) Could not search for shielded parent projects: ${error?.message}`,
        LogLevel.Info
      )
      return []
    }
  }

  /**
   * Get child projects for a project. Gets the GtChildProjects field
   * from project properties and transforms SharePoint data.
   */
  public async getChildProjects<T>(
    webUrl: string,
    constructor: new (item: any, web: IWeb) => T
  ): Promise<T[]> {
    try {
      if (this.shieldedProjectState === 'unresolved') return []
      // A shielded program keeps its children on its own site; it has no entry in the hub.
      const [currentProject] =
        this.shieldedProjectState === 'shielded'
          ? await this._sp.web.lists
              .getByTitle(resource.Lists_ProjectProperties_Title)
              .items.select('Id', 'GtChildProjects')
              .top(1)()
          : await this._getList('PROJECTS')
              .items.filter(`GtSiteUrl eq '${webUrl}'`)
              .select('Id', 'GtChildProjects')()

      if (!currentProject?.GtChildProjects) {
        return []
      }

      let childProjects: Array<{
        SiteId: string
        Title: string
        SPWebURL?: string
        Path?: string
      }> = []
      try {
        childProjects = JSON.parse(currentProject.GtChildProjects)
      } catch (error) {
        Logger.write(
          `(PortalDataService) (getChildProjects) Failed to parse GtChildProjects JSON: ${
            error?.message ?? error
          }`,
          LogLevel.Warning
        )
        return []
      }

      if (!Array.isArray(childProjects) || childProjects.length === 0) {
        return []
      }

      const seen = new Set<string>()
      const uniqueChildProjects = childProjects.filter((project) => {
        if (!project?.SiteId || seen.has(project.SiteId)) return false
        seen.add(project.SiteId)
        return true
      })

      return uniqueChildProjects.map(
        (project) =>
          new constructor(
            {
              Title: project.Title,
              GtSiteUrl: project.SPWebURL || project.Path,
              GtSiteId: project.SiteId
            },
            this.web
          )
      )
    } catch (error) {
      console.warn('Failed to fetch child projects:', error)
      return []
    }
  }

  /**
   * Get programs from the projects list in the portfolio site.
   */
  public async getPrograms<T>(constructor: new (item: any, web: IWeb) => T): Promise<T[]> {
    try {
      const items = await this.getItems(
        this._configuration.listNames.PROJECTS,
        constructor,
        {
          ViewXml: `<View>
  <Query>
    <OrderBy>
      <FieldRef Name="Title" />
    </OrderBy>
    <Where>
      <Eq>
        <FieldRef Name="GtIsProgram" />
        <Value Type="Boolean">1</Value>
      </Eq>
  </Where>
  </Query>
</View>`
        },
        []
      )
      return items
    } catch (error) {
      return []
    }
  }

  /**
   * Reads configured hub project columns, returning none when the list is unavailable.
   */
  public async getProjectColumns(): Promise<ProjectColumn[]> {
    if (!this.isListAvailable('PROJECT_COLUMNS')) return []
    try {
      const spItems = await this._getList('PROJECT_COLUMNS')
        .items.select(...getClassProperties(SPProjectColumnItem))
        .top(500)<SPProjectColumnItem[]>()
      return spItems.map((item) => new ProjectColumn(item))
    } catch (error) {
      this._handleAvailabilityError(error, 'getProjectColumns', 'PROJECT_COLUMNS')
      return []
    }
  }

  /**
   * Get project status sections using `DefaultCaching`.
   */
  public async getProjectStatusSections(): Promise<SectionModel[]> {
    if (!this.isListAvailable('STATUS_SECTIONS')) return []
    try {
      const items = await this._getList('STATUS_SECTIONS').items.using(DefaultCaching)()
      return items.map((item) => new SectionModel(item))
    } catch (error) {
      this._handleAvailabilityError(error, 'getProjectStatusSections', 'STATUS_SECTIONS')
      return []
    }
  }

  /**
   * Ensures a folder in the attachments library for the status report.
   */
  private async ensureAttachmentsFolder(report: StatusReport): Promise<IFolder> {
    const folderName = report.id.toString()
    const list = this._getList('PROJECT_STATUS_ATTACHMENTS')
    try {
      await list.rootFolder.folders.getByUrl(folderName)()
      return list.rootFolder.folders.getByUrl(folderName)
    } catch (error) {
      await list.rootFolder.folders.addUsingPath(folderName)
      return list.rootFolder.folders.getByUrl(folderName)
    }
  }

  /**
   * Publishes a status report and uploads its attachments to the hidden report library.
   * SharePoint receives the current time; the returned model uses `reportDate`.
   *
   * @param attachments Attachments to upload in the attachments folder (in a separate hidden library)
   * @param publishedString String value for published state
   */
  public async publishStatusReport(
    report: StatusReport,
    reportDate: string,
    attachments: StatusReportAttachment[],
    publishedString?: string
  ): Promise<StatusReport> {
    const projectStatusList = this._getList('PROJECT_STATUS')
    try {
      const attachmentsFolder = await this.ensureAttachmentsFolder(report)
      const [, ...attachmentResults] = await Promise.all([
        projectStatusList.items.getById(report.id).update({
          GtModerationStatus: publishedString,
          GtLastReportDate: new Date()
        }),
        ...attachments.map(({ url, content }) =>
          attachmentsFolder.files.addUsingPath(url, content, {
            Overwrite: true
          })
        )
      ])
      attachments = attachmentResults.map((info) => ({
        name: info.Name,
        url: info.ServerRelativeUrl
      }))
      return report.initAttachments(attachments).setValues({
        GtModerationStatus: publishedString,
        GtLastReportDate: reportDate
      })
    } catch (error) {
      throw error
    }
  }

  /**
   * Updates a status report in SharePoint and applies the same values to its model.
   */
  public async updateStatusReport(
    report: StatusReport,
    properties: Record<string, any>
  ): Promise<StatusReport> {
    const projectStatusList = this._getList('PROJECT_STATUS')
    try {
      await projectStatusList.items.getById(report.id).update(properties)
      return report.setValues(properties)
    } catch (error) {
      throw error
    }
  }

  /**
   * Delete status report by ID
   */
  public async deleteStatusReport(id: number): Promise<void> {
    await this._getList('PROJECT_STATUS').items.getById(id).delete()
  }

  /**
   * Get project column configuration using `DefaultCaching`.
   */
  public async getProjectColumnConfig(): Promise<ProjectColumnConfig[]> {
    if (!this.isListAvailable('PROJECT_COLUMN_CONFIGURATION')) return []
    try {
      const spItems = await this._getList('PROJECT_COLUMN_CONFIGURATION')
        .items.orderBy('ID', true)
        .expand('GtPortfolioColumn', 'GtPortfolioColumnTooltip')
        .select(
          ...getClassProperties(SPProjectColumnConfigItem),
          'GtPortfolioColumn/Title',
          'GtPortfolioColumn/GtInternalName',
          'GtPortfolioColumnTooltip/GtManagedProperty'
        )
        .using(DefaultCaching)<SPProjectColumnConfigItem[]>()
      return spItems.map((item) => new ProjectColumnConfig(item))
    } catch (error) {
      this._handleAvailabilityError(error, 'getProjectColumnConfig', 'PROJECT_COLUMN_CONFIGURATION')
      return []
    }
  }

  /**
   * Adds a new column to the project columns list and adds the column to the specified view.
   *
   * @param properties Properties for the new column (`Id` will be omitted)
   * @returns The id of the new column. A failure is thrown, for the form to show.
   */
  public async addColumnToPortfolioView(
    properties: SPProjectColumnItem,
    view: PortfolioOverviewView
  ): Promise<number> {
    const projectColumnsList = this._getList('PROJECT_COLUMNS')
    const viewItem = this._getList('PORTFOLIO_VIEWS').items.getById(view.id as any)
    // The view's columns and order as stored, not as `view` shows them: it leaves out the columns
    // hidden in the portfolio, and writing those back took the hidden ones out of the view.
    const stored = await viewItem.select('GtPortfolioColumnsId', 'GtPortfolioColumnOrder')<
      Pick<SPPortfolioOverviewViewItem, 'GtPortfolioColumnsId' | 'GtPortfolioColumnOrder'>
    >()
    const columnIds = Array.isArray(stored?.GtPortfolioColumnsId)
      ? stored.GtPortfolioColumnsId
      : (stored?.GtPortfolioColumnsId?.results ?? [])
    const columnOrder = tryParseJson<number[]>(stored?.GtPortfolioColumnOrder, [])
    const column = await projectColumnsList.items.add(_.omit(properties, ['Id']))
    const update: Record<string, any> = {
      GtPortfolioColumnsId: [...columnIds, column.Id]
    }
    // A view with its own column order sorts by it alone, so the new column must join it, at the
    // end, or it would sort first on the next load.
    if (!_.isEmpty(columnOrder)) {
      update.GtPortfolioColumnOrder = JSON.stringify([...columnOrder, column.Id])
    }
    await viewItem.update(update)
    return column.Id
  }

  /**
   * Get portfolio overview views. Returns all shared views and personal views.
   */
  public async getPortfolioOverviewViews(): Promise<PortfolioOverviewView[]> {
    const email = this._configuration.spfxContext.pageContext.user.email
    const filter = `GtPortfolioIsPersonalView eq 0 or (GtPortfolioIsPersonalView eq 1 and Author/EMail eq '${email}')`
    const spItems = await this._getList('PORTFOLIO_VIEWS')
      .items.select(...getClassProperties(SPPortfolioOverviewViewItem), 'Author/EMail')
      .expand('Author')
      .filter(filter)
      .orderBy('GtSortOrder', true)<SPPortfolioOverviewViewItem[]>()
    return spItems.map((item) => new PortfolioOverviewView(item))
  }

  /**
   * Get list form urls
   */
  public async getListFormUrls(
    list: PortalDataServiceList
  ): Promise<{ defaultNewFormUrl: string; defaultEditFormUrl: string }> {
    const urls = await this._getList(list)
      .select('DefaultNewFormUrl', 'DefaultEditFormUrl')
      .expand('DefaultNewFormUrl', 'DefaultEditFormUrl')<{
      DefaultNewFormUrl: string
      DefaultEditFormUrl: string
    }>()
    return {
      defaultNewFormUrl: makeUrlAbsolute(urls.DefaultNewFormUrl),
      defaultEditFormUrl: makeUrlAbsolute(urls.DefaultEditFormUrl)
    }
  }

  /**
   * Checks if the current user has the specified permissions to the
   * specified list.
   */
  public async currentUserHasPermissionsToList(
    list: PortalDataServiceList,
    permissionKind: PermissionKind
  ): Promise<boolean> {
    return await this._getList(list).currentUserHasPermissions(permissionKind)
  }

  /**
   * Sync list with project properties from hub site.
   *
   * A field the list lacks is added from the project site's site column of that name, unless that
   * one is hidden from the edit form; any other field is made on the list from the hub's schema.
   * For a shielded project every field comes from a site column, made first from the hub's site
   * column where the site lacks it (`fromSiteColumns`): search gives the portfolio the values of
   * such a field only. A field the hub's content type hides in its forms is the exception. It
   * stays a column of the list's own, hidden as the content type has it, as for any project: the
   * site column is the status report list's too, where a report fills the field in.
   */
  public async syncList(params: SyncListParams): Promise<ISyncListReturnType> {
    const fieldsAdded: SPField[] = []
    const fromSiteColumns = params.fromSiteColumns ?? this.isShieldedProject
    const web = spfi(params.url).using(AssignFrom(this._sp.web)).web
    const { jsomContext } = await initJsom(params.url, { loadTaxonomy: true })
    const { enableContentTypes, settings } = getProjectPropertiesListSettings(
      this.isShieldedProject
    )
    const [hubContentType, targetSiteFields, ensureList] = await Promise.all([
      this._getContentType(params.contentTypeId),
      this._getSiteFields(web),
      web.lists.ensure(params.listName, '', 100, enableContentTypes, settings)
    ])
    const listFields = await this.getListFields(params.listName, undefined, web)
    const spList = jsomContext.web.get_lists().getByTitle(params.listName)
    // Read when the first field is to come from a site column, and not at all for a list in sync.
    let hubSiteColumns: Promise<HubSiteColumn[]>
    const getHubSiteColumns = () => {
      if (!hubSiteColumns) hubSiteColumns = this._getHubSiteColumns()
      return hubSiteColumns
    }
    for (const field of hubContentType.Fields) {
      const [listField] = listFields.filter((fld) => fld.InternalName === field.InternalName)
      if (listField) {
        Logger.log({
          message: `(PortalDataService) (syncList) Field [${field.InternalName}] already exists on list [${params.listName}].`,
          level: LogLevel.Info
        })
        continue
      }
      try {
        const [fieldLink] = hubContentType.FieldLinks.filter((fl) => fl.Name === field.InternalName)
        Logger.log({
          message: `(PortalDataService) (syncList) Adding field [${field.InternalName}] to list [${params.listName}].`,
          level: LogLevel.Info
        })
        if (params.progressFunc) {
          params.progressFunc(format(strings.SyncListAddingField, field.Title))
        }
        const keepsOwnColumn =
          fromSiteColumns && isHiddenByContentType(field, await getHubSiteColumns())
        const siteField = keepsOwnColumn
          ? undefined
          : (findSiteColumn(targetSiteFields, field.InternalName, fromSiteColumns) ??
            (fromSiteColumns
              ? await this._createSiteColumn(web, field, await getHubSiteColumns())
              : undefined))
        if (siteField) {
          const fldToAdd = jsomContext.web
            .get_fields()
            .getByInternalNameOrTitle(siteField.InternalName)
          const newField = spList.get_fields().add(fldToAdd)
          if (fieldLink && fieldLink.Required) {
            newField.set_required(true)
            newField.updateAndPushChanges(true)
          }
          fieldsAdded.push(siteField)
        } else {
          const fieldToCreate = spList
            .get_fields()
            .addFieldAsXml(
              transformFieldXml(field.SchemaXml, { DisplayName: field.InternalName }),
              false,
              SP.AddFieldOptions.addToDefaultContentType
            )
          if (fieldLink && fieldLink.Required) {
            fieldToCreate.set_required(true)
          }
          fieldToCreate.set_title(field.Title)
          fieldToCreate.updateAndPushChanges(true)
          fieldsAdded.push(field)
        }
        await executeQuery(jsomContext)
      } catch (error) {}
    }
    try {
      const templateParametersField = spList
        .get_fields()
        .addFieldAsXml(
          this._configuration.templateParametersFieldXml,
          false,
          SP.AddFieldOptions.addToDefaultContentType
        )
      templateParametersField.updateAndPushChanges(true)
      await executeQuery(jsomContext)
    } catch {}
    if (ensureList.created && params.properties) {
      await ensureList.list.items.add(params.properties)
    }
    return { ...ensureList, fieldsAdded }
  }

  /**
   * Makes a hub field a site column on the project site, from the hub's site column of that name:
   * the field's own schema is what the content type says of it. Where that fails, the sync goes
   * on and makes the field on the list instead, as for a project that is not shielded.
   *
   * @param web The project site
   * @param field The field, as the hub's content type has it
   *
   * @returns The field, or nothing when the site column could not be made
   */
  private async _createSiteColumn<T extends { InternalName: string; SchemaXml: string }>(
    web: IWeb,
    field: T,
    hubSiteColumns: HubSiteColumn[]
  ): Promise<T | undefined> {
    try {
      await web.fields.createFieldAsXml(
        transformFieldXml(getSiteColumnSchema(field, hubSiteColumns))
      )
      return field
    } catch (error) {
      Logger.log({
        message: `(PortalDataService) (syncList) Could not make [${field.InternalName}] a site column on the project site, so the list gets a column of its own, whose values search does not give the portfolio.`,
        data: error,
        level: LogLevel.Warning
      })
      return undefined
    }
  }

  /**
   * The hub's site columns, for a site column of the project site to be made from. Where they
   * cannot be read, the site column is made from the field as the hub's content type has it.
   */
  private async _getHubSiteColumns(): Promise<HubSiteColumn[]> {
    try {
      return await this.web.fields.select('InternalName', 'SchemaXml')<HubSiteColumn[]>()
    } catch (error) {
      Logger.log({
        message: `(PortalDataService) (syncList) Could not read the hub's site columns, so a site column of the project site is made from the field as the hub's content type has it.`,
        data: error,
        level: LogLevel.Warning
      })
      return []
    }
  }

  /**
   * Get content type by ID from the portal site. Expands `Fields` and `FieldLinks`.
   */
  private async _getContentType(contentTypeId: string): Promise<ISPContentType> {
    const contentType = await this.web.contentTypes
      .getById(contentTypeId)
      .select(
        'StringId',
        'Name',
        'Fields/InternalName',
        'Fields/Title',
        'Fields/SchemaXml',
        'Fields/InternalName',
        'FieldLinks/Name',
        'FieldLinks/Required'
      )
      .expand('Fields', 'FieldLinks')<ISPContentType>()
    return contentType
  }

  /**
   * Get site fields
   *
   * @param web Web (default: `this.web`)
   */
  private async _getSiteFields(web = this.web): Promise<SPField[]> {
    const siteFields = await web.fields.select(...getClassProperties(SPField))<SPField[]>()
    return siteFields
  }

  /**
   * Get files using `DefaultCaching` and maps them to the specified constructor.
   */
  public async getFiles<T>(
    listName: string,
    constructor: new (file: any, web: IWeb) => T
  ): Promise<T[]> {
    const files = await this.web.lists.getByTitle(listName).rootFolder.files.using(DefaultCaching)()
    return files.map((file) => new constructor(file, this._spPortal.web))
  }

  /**
   * Get items and maps them to the specified constructor.
   *
   * @param query Caml query if `getItemsByCAMLQuery` should be used
   * @param expands Expands for `getItemsByCAMLQuery`
   */
  public async getItems<T>(
    listName: string,
    constructor: new (item: any, web: IWeb, sp?: SPFI) => T,
    query?: ICamlQuery,
    expands?: string[]
  ): Promise<T[]> {
    try {
      if (stringIsNullOrEmpty(listName)) return []
      const list = this.web.lists.getByTitle(listName)
      let items: any[]
      if (query) items = await list.getItemsByCAMLQuery(query, ...(expands ?? []))
      else items = await list.items.using(DefaultCaching)()
      return items.map((item) => new constructor(item, this.web, this._sp))
    } catch (error) {
      throw new Error(`Error getting items from list ${listName}: ${error.message}`)
    }
  }

  /**
   * Add status report with the specified `properties` and `contentTypeId`. A new
   * `StatusReport` instance is returned.
   */
  public async addStatusReport(
    properties: Record<string, any>,
    contentTypeId: string
  ): Promise<StatusReport> {
    const list = this._getList('PROJECT_STATUS')
    if (contentTypeId) {
      const contentTypes = await list.contentTypes()
      const ct = find(contentTypes, (ct) => ct.StringId.indexOf(contentTypeId) === 0)
      if (ct) properties.ContentTypeId = ct.StringId
    }
    const itemData = await this.addItemToList<Record<string, any>>('PROJECT_STATUS', properties)
    return new StatusReport(new ItemFieldValues(itemData))
  }

  /**
   * Update project content column with new values for properties `GtColMinWidth` and `GtColMaxWidth`,
   * as well as the `GtFieldDataType` property if parameter `persistRenderAs` is true.
   *
   * @param columnItem Project content column
   */
  public async updateProjectContentColumn(
    _list: PortalDataServiceList,
    columnItem: SPProjectContentColumnItem,
    persistRenderAs = false
  ): Promise<IItemUpdateResultData> {
    try {
      const list = this._getList(_list)
      const properties: SPProjectContentColumnItem = _.pick(
        columnItem,
        [
          'Title',
          'GtColMinWidth',
          'GtColMaxWidth',
          persistRenderAs && 'GtFieldDataTypeProperties',
          persistRenderAs && 'GtFieldDataType',
          'GtIsGroupable'
        ].filter(Boolean)
      )
      return await list.items.getById(columnItem.Id).update(properties)
    } catch (error) {
      throw new Error(error)
    }
  }

  /**
   * Update the data source item with title `dataSourceTitle` with the properties in `properties`.
   *
   * @param shouldReplace Should replace the existing columns
   */
  public async updateDataSourceItem(
    _list: PortalDataServiceList,
    properties: SPDataSourceItem,
    dataSourceTitle: string,
    shouldReplace: boolean = false
  ): Promise<IItemUpdateResultData> {
    try {
      const list = this._getList(_list)
      const [item] = await list.items.filter(`Title eq '${dataSourceTitle}'`)()
      if (item.GtProjectContentColumnsId && !shouldReplace) {
        properties.GtProjectContentColumnsId = [
          ...item.GtProjectContentColumnsId,
          properties.GtProjectContentColumnsId
        ]
        return await list.items.getById(item.Id).update(properties)
      } else {
        properties.GtProjectContentColumnsId = properties.GtProjectContentColumnsId as number[]
        return await list.items.getById(item.Id).update(properties)
      }
    } catch (error) {
      throw new Error(error)
    }
  }

  /**
   * Fetch project content columns from the project content columns SharePoint list on the hub site
   * with the specified `dataSourceCategory` or without a category. The result is transformed into
   * `ProjectColumn` objects. The `renderAs` property is set to the `dataType` property in lower case
   * and with spaces replaced with underscores.
   *
   * If the `dataSourceCategory` is null or empty, all columns are returned. The benefit overview's
   * category under its earlier name counts as the same category (`isSameDataSourceCategory`).
   *
   * @param dataSourceCategory Category for data source (optional - returns all columns if not specified)
   * @param level Level for data source
   */
  public async fetchProjectContentColumns(
    _list: PortalDataServiceList,
    dataSourceCategory?: string,
    level?: string
  ) {
    try {
      const list = this._getList(_list)
      const columnItems = await list.items
        .select(...Object.keys(new SPProjectContentColumnItem()))
        .top(500)()

      if (stringIsNullOrEmpty(dataSourceCategory)) {
        return columnItems.map((item) => new ProjectContentColumn(item))
      }

      const filteredColumnItems = columnItems.filter(
        (col) =>
          isSameDataSourceCategory(col.GtDataSourceCategory, dataSourceCategory) ||
          col.GtDataSourceCategory === null ||
          (!col.GtDataSourceCategory && !col.GtDataSourceLevel) ||
          (!col.GtDataSourceCategory && _.contains(col.GtDataSourceLevel, level))
      )

      return filteredColumnItems.map((item) => new ProjectContentColumn(item))
    } catch (error) {
      throw new Error(error)
    }
  }

  /**
   * Adds a new column to the project content columns list and adds the column to the specified data source.
   *
   * @param properties Properties for the new column (`Id` will be omitted)
   * @returns The id of the new column. A failure is thrown, for the form to show.
   */
  public async addColumnToDataSource(
    properties: SPProjectContentColumnItem,
    dataSource: DataSource
  ): Promise<number> {
    const projectContentColumnsList = this._getList('PROJECT_CONTENT_COLUMNS')
    const dataSourceList = this._getList('DATA_SOURCES')
    const column = await projectContentColumnsList.items.add(_.omit(properties, ['Id']))
    await dataSourceList.items.getById(dataSource.id as any).update({
      GtProjectContentColumnsId: [...dataSource.columns.map((c) => c.id), column.Id]
    })
    return column.Id
  }

  /**
   * Add item to a list
   */
  public async addItemToList<T = any>(
    list: PortalDataServiceList,
    properties: Record<string, any>
  ): Promise<T> {
    this._assertWritable(list)
    try {
      const itemAddResult = await this._getList(list).items.add(properties)
      return itemAddResult as T
    } catch (error) {
      throw new Error(error)
    }
  }

  /**
   * Update item in a list
   */
  public async updateItemInList<T = IItemUpdateResultData>(
    list: PortalDataServiceList,
    itemId: number,
    properties: Record<string, any>
  ): Promise<T> {
    this._assertWritable(list)
    try {
      const itemUpdateResult = await this._getList(list).items.getById(itemId).update(properties)
      return itemUpdateResult as unknown as T
    } catch (error) {
      throw new Error(error)
    }
  }

  /**
   * Deletes the item with the specified ID from the specified list by moving it to the site's
   * recycle bin, from where it can be restored. Deleted for good, a column the column forms
   * deleted by mistake could not be brought back. Rejects for a shielded project and a hub list
   * it never writes to (`_assertWritable`).
   *
   * @returns `true` when the item was moved to the recycle bin, `false` when it could not be
   */
  public async deleteItemFromList(list: PortalDataServiceList, itemId: number): Promise<boolean> {
    this._assertWritable(list)
    try {
      await this._getList(list).items.getById(itemId).recycle()
      return true
    } catch {
      return false
    }
  }

  /**
   * Get status reports using caching by default. Can be turned off by setting
   * `useCaching` to `false`.
   */
  public async getStatusReports({
    filter = '',
    top,
    select,
    useCaching = true,
    userFields = []
  }: GetStatusReportsOptions): Promise<StatusReport[]> {
    if (!this.isListAvailable('PROJECT_STATUS')) return []
    if (!this._configuration.spfxContext.pageContext) {
      throw new Error(
        '(PortalDataService) (getStatusReports) `pageContext` is missing from the SPFx context.'
      )
    }
    if (stringIsNullOrEmpty(filter))
      filter = `GtSiteId eq '${this._configuration.spfxContext.pageContext.site.id.toString()}'`
    try {
      const list = this._getList('PROJECT_STATUS')
      let items = list.items
        .filter(filter)
        .expand('FieldValuesAsText', 'AttachmentFiles')
        .orderBy('Id', false)
      if (top) items = items.top(top)
      if (select) items = items.select(...select)
      if (useCaching) items = items.using(DefaultCaching)
      const reportItems = await items()
      const userFieldValues = await this._getStatusReportUserFieldValues(
        filter,
        userFields,
        useCaching
      )
      const termNames = await this._getTermNames(termNumbersOf(reportItems), useCaching)
      const reports = withTermNames(reportItems, termNames).map((i) => {
        const itemFieldValues = ItemFieldValues.create({
          fieldValues: { ...i, ...(userFieldValues.get(i.Id) ?? {}) },
          fieldValuesAsText: i.FieldValuesAsText
        })
        return new StatusReport(itemFieldValues)
      })
      return reports
    } catch (error) {
      Logger.write(
        `(PortalDataService) (getStatusReports) Failed to fetch status reports using filter '${filter}': ${error?.message}`,
        LogLevel.Error
      )
      // eslint-disable-next-line no-console
      console.error('(PortalDataService) (getStatusReports) Failed to fetch status reports.', {
        filter,
        error
      })
      this._handleAvailabilityError(error, 'getStatusReports', 'PROJECT_STATUS')
      return []
    }
  }

  /**
   * The names of the terms with the given numbers (`WssId`) in the hidden list of terms of the
   * site that holds the status reports, in the language of the page's site when that is
   * Norwegian or English. Nothing is read without numbers. A list that cannot be read gives no
   * names, and the reports keep the texts SharePoint gave.
   */
  private async _getTermNames(
    numbers: number[],
    useCaching: boolean
  ): Promise<Map<number, string>> {
    const names = new Map<number, string>()
    if (numbers.length === 0) return names
    const language = this._configuration.spfxContext?.pageContext?.web?.language
    const nameColumns = [1033, 1044].includes(language) ? [`Term${language}`, 'Term'] : ['Term']
    try {
      const list = this._webFor('PROJECT_STATUS').lists.getByTitle(TAXONOMY_HIDDEN_LIST_TITLE)
      for (let start = 0; start < numbers.length; start += 100) {
        const batch = numbers.slice(start, start + 100)
        let query = list.items
          .select('ID', ...nameColumns)
          .filter(batch.map((n) => `ID eq ${n}`).join(' or '))
          .top(batch.length)
        if (useCaching) query = query.using(DefaultCaching)
        for (const row of await query<Record<string, any>[]>()) {
          const name = nameColumns.map((column) => row[column]).find(Boolean)
          if (name) names.set(row.ID, name)
        }
      }
    } catch (error) {
      Logger.write(
        `(PortalDataService) (_getTermNames) Could not read the names of the terms in the status reports: ${error?.message}`,
        LogLevel.Warning
      )
    }
    return names
  }

  /**
   * Get expanded values (`Id`, `Title`, `EMail`) for the specified user fields on
   * the status reports matching `filter`, keyed by item ID. This is fetched in a
   * separate query because expanding user fields requires an explicit `$select`,
   * which does not combine with the `FieldValuesAsText`/`AttachmentFiles` expands
   * used for the reports themselves. Failures are logged and yield an empty map —
   * the report list must never fail because person values could not be expanded.
   */
  private async _getStatusReportUserFieldValues(
    filter: string,
    userFields: string[],
    useCaching: boolean
  ): Promise<Map<number, Record<string, any>>> {
    const userFieldValues = new Map<number, Record<string, any>>()
    if (userFields.length === 0) return userFieldValues
    try {
      let items = this._getList('PROJECT_STATUS')
        .items.filter(filter)
        .select(
          'Id',
          ...userFields.map((fieldName) => `${fieldName}/Id`),
          ...userFields.map((fieldName) => `${fieldName}/Title`),
          ...userFields.map((fieldName) => `${fieldName}/EMail`)
        )
        .expand(...userFields)
      if (useCaching) items = items.using(DefaultCaching)
      for (const item of await items()) {
        userFieldValues.set(
          item.Id,
          userFields.reduce(
            (values, fieldName) => {
              if (item[fieldName]) values[fieldName] = item[fieldName]
              return values
            },
            {} as Record<string, any>
          )
        )
      }
    } catch (error) {
      Logger.write(
        `(PortalDataService) (getStatusReports) Failed to expand user fields [${userFields.join(
          ', '
        )}]: ${error?.message}`,
        LogLevel.Warning
      )
      // eslint-disable-next-line no-console
      console.warn('(PortalDataService) (getStatusReports) Failed to expand user fields.', {
        userFields,
        error
      })
    }
    return userFieldValues
  }

  /**
   * Get attachments for the specified status report. If the attachment filename
   * contains `.txt` or `.json` the content will be fetched and added to the
   * attachment object.
   */
  public async getStatusReportAttachments(report: StatusReport): Promise<StatusReport> {
    const web = this._webFor('PROJECT_STATUS_ATTACHMENTS')
    let attachmentFiles: { Name: string; ServerRelativeUrl: string }[] = []
    try {
      // Read only: a report without attachments has no folder, and a reader may not create one.
      attachmentFiles = await this._getList('PROJECT_STATUS_ATTACHMENTS')
        .rootFolder.folders.getByUrl(report.id.toString())
        .files.using(DefaultCaching)()
    } catch (error) {
      Logger.write(
        `(PortalDataService) (getStatusReportAttachments) No attachments read for report ${report.id}: ${error?.message}`,
        LogLevel.Info
      )
    }
    const attachmentFilesContent = await Promise.all(
      attachmentFiles.map(async ({ Name: name, ServerRelativeUrl: url }) => {
        const attachment: StatusReportAttachment = {
          name,
          url
        }
        if (url.indexOf('.txt') !== -1 || url.indexOf('.json') !== -1) {
          attachment.content = await web.getFileByServerRelativePath(url).getText()
        }
        return attachment
      })
    )
    return report.initAttachments(attachmentFilesContent)
  }

  /**
   * Get status report list props (`Id` and `DefaultEditFormUrl`). The list ID
   * is used as `targetListId` for the edit panel, so user/taxonomy/lookup
   * values are resolved against the list the reports are stored in: the hub's, or the project
   * site's own for a shielded project.
   */
  public getStatusReportListProps(): Promise<{ Id: string; DefaultEditFormUrl: string }> {
    try {
      return this._getList('PROJECT_STATUS')
        .select('Id', 'DefaultEditFormUrl')
        .expand('DefaultEditFormUrl')<{ Id: string; DefaultEditFormUrl: string }>()
    } catch (error) {
      throw error
    }
  }

  /**
   * Get list fields
   *
   * @param web Web (default: the web that holds the list)
   */
  public async getListFields(
    list: PortalDataServiceList | string,
    filter?: string,
    web?: IWeb
  ): Promise<SPField[]> {
    web =
      web ??
      (this._configuration.listNames[list] ? this._webFor(list as PortalDataServiceList) : this.web)
    let fields = web.lists
      .getByTitle(this._configuration.listNames[list] || list)
      .fields.select(...getClassProperties(SPField))
    if (filter) {
      fields = fields.filter(filter)
    }
    const listFields = await fields()
    return this._mapFields(listFields)
  }

  /**
   * Gets fields for the specified content type.
   *
   * @param parent The web or the list that has the content type (default: `this.web`)
   */
  public async getContentTypeFields(
    contentTypeId: string,
    parent: Pick<IWeb, 'contentTypes'> = this.web
  ): Promise<SPField[]> {
    const { Fields } = await parent.contentTypes
      .getById(contentTypeId)
      .select(
        getClassProperties(SPField)
          .map((p) => `Fields/${p}`)
          .join(',')
      )
      .expand('Fields')<ISPContentType>()
    return this._mapFields(Fields)
  }

  /**
   * The fields a status report is edited by: those of the status report content type, read where
   * the reports are. A shielded project has them on its own list for status reports, in the list's
   * copy of the content type: the content type on the project site itself is created without
   * fields, and the fields are added to the list (`ShieldedProjectService`). A list set up with a
   * template's own content type has a copy of that one, which is built on the one asked for.
   * Other projects read the hub's content type. Throws while it is unresolved whether the project
   * is shielded.
   *
   * @param contentTypeId ID of the status report content type
   */
  public async getStatusReportFields(contentTypeId: string): Promise<SPField[]> {
    if (!this._isRoutedToProject('PROJECT_STATUS')) return this.getContentTypeFields(contentTypeId)
    const list = this._getList('PROJECT_STATUS')
    const ids = (await list.contentTypes.select('StringId')<{ StringId: string }[]>()).map(
      ({ StringId }) => StringId
    )
    const listContentTypeId =
      ids.find((id) => isListContentTypeOf(id, contentTypeId)) ??
      ids.find((id) => isBuiltOnContentType(id, contentTypeId))
    if (!listContentTypeId) {
      Logger.write(
        `(PortalDataService) (getStatusReportFields) The project's list for status reports has no content type built on ${contentTypeId}, so a report has no fields to edit.`,
        LogLevel.Warning
      )
      return []
    }
    return this.getContentTypeFields(listContentTypeId, list)
  }

  /**
   * Get project admin roles
   */
  public async getProjectAdminRoles(): Promise<ProjectAdminRole[]> {
    if (!this.isListAvailable('PROJECT_ADMIN_ROLES')) return []
    try {
      const spItems = await this._getList('PROJECT_ADMIN_ROLES')
        .items.select(
          'ContentTypeId',
          'Id',
          'Title',
          'GtGroupName',
          'GtGroupLevel',
          'GtProjectFieldName',
          'GtProjectAdminPermissions/GtProjectAdminPermissionId'
        )
        .expand('GtProjectAdminPermissions')<SPProjectAdminRoleItem[]>()
      return spItems.map((item) => new ProjectAdminRole(item))
    } catch (error) {
      this._handleAvailabilityError(error, 'getProjectAdminRoles', 'PROJECT_ADMIN_ROLES')
      return []
    }
  }

  /**
   * Get project template by name. Using `DefaultCaching` by default.
   *
   * @param cache Cache configuration to use (default: `DefaultCaching`)
   */
  public async getProjectTemplate(
    templateName: string,
    cache = DefaultCaching
  ): Promise<ProjectTemplate> {
    if (
      !this.isListAvailable('PROJECT_TEMPLATE_CONFIGURATION') ||
      stringIsNullOrEmpty(templateName)
    )
      return null
    try {
      const [spItem] = await this._getList('PROJECT_TEMPLATE_CONFIGURATION')
        .items.select('*', 'FieldValuesAsText')
        .expand('FieldValuesAsText')
        .filter(`Title eq '${templateName}'`)
        .using(cache)<IProjectTemplateSPItem[]>()
      if (!spItem) return null
      return new ProjectTemplate(spItem)
    } catch (error) {
      this._handleAvailabilityError(error, 'getProjectTemplate', 'PROJECT_TEMPLATE_CONFIGURATION')
      return null
    }
  }

  /**
   * Get project data for the current site URL as an `ItemFieldValues` object.
   */
  public async getProjectData() {
    try {
      const url = this._configuration.spfxContext.pageContext.site.absoluteUrl
      const list = this._getList('PROJECT_DATA')
      const [spItem] = await list.items.select('Id').filter(`GtSiteUrl eq '${url}'`)()
      if (!spItem) return null
      const item = list.items.getById(spItem.Id)
      const fieldValues = await getItemFieldValues(item, [], true)
      return fieldValues
    } catch (error) {
      return null
    }
  }

  /**
   * Update idea data for the current site URL. Updates the element in the idea
   * process list with a new idea decision. Normally it's set to approved and
   * synced when idea project data is synced to the project.
   */
  public async updateIdeaData(
    fieldValues: ItemFieldValues,
    ideaDecision: string
  ): Promise<boolean> {
    try {
      const list = this._getList('IDEA_PROCESSING')
      const [spItem] = await list.items
        .filter(`GtIdeaProjectDataId eq '${fieldValues.id}'`)
        .top(1)
        .select('Id')()
      if (!spItem) return false
      const item = list.items.getById(spItem.Id)
      await item.update({
        GtIdeaDecision: ideaDecision
      })
    } catch (error) {
      return false
    }
  }

  /**
   * Retrieves the global settings from the "GLOBAL_SETTINGS" list.
   *
   * @returns A Promise that resolves to a Map containing the global settings.
   */
  public async getGlobalSettings(): Promise<Map<string, string>> {
    const intialMap = new Map<string, string>()
    if (!this.isListAvailable('GLOBAL_SETTINGS')) return intialMap
    try {
      const settingsList = this._getList('GLOBAL_SETTINGS')
      const spItems = await settingsList.items
        .select('Id', 'GtSettingsKey', 'GtSettingsValue')
        .filter('GtSettingsEnabled eq 1')
        .using(DefaultCaching)()
      return spItems.reduce((acc, cur) => {
        acc.set(cur.GtSettingsKey, cur.GtSettingsValue)
        return acc
      }, intialMap)
    } catch (error) {
      this._handleAvailabilityError(error, 'getGlobalSettings', 'GLOBAL_SETTINGS')
      return intialMap
    }
  }

  /**
   * Get project details for the current site ID. Returns the id, title and
   * whether or not the project is a parent project. If no project is found
   * `null` is returned.
   */
  public async getProjectDetails(): Promise<IProjectDetails> {
    if (this.shieldedProjectState === 'shielded') return this._getShieldedProjectDetails()
    if (this.isShieldedProject || !this.isListAvailable('PROJECTS')) return null
    try {
      const siteId = this._configuration.spfxContext.pageContext.site.id
      const [project] = await this._getList('PROJECTS').items.filter(`GtSiteId eq '${siteId}'`)()
      if (!project) return null
      return {
        id: project.Id,
        title: project.Title,
        isParentProject: project.GtIsParentProject || project.GtIsProgram
      } as IProjectDetails
    } catch (error) {
      this._handleAvailabilityError(error, 'getProjectDetails', 'PROJECTS')
      return null
    }
  }

  /**
   * Project details of a shielded project, from its properties item on the project site: it has
   * no entry in the hub.
   */
  private async _getShieldedProjectDetails(): Promise<IProjectDetails> {
    try {
      const [item] = await this._sp.web.lists
        .getByTitle(resource.Lists_ProjectProperties_Title)
        .items.select('Id', 'Title', 'GtIsParentProject', 'GtIsProgram')
        .top(1)()
      if (!item) return null
      return {
        id: item.Id,
        title: item.Title,
        isParentProject: item.GtIsParentProject || item.GtIsProgram
      }
    } catch (error) {
      Logger.write(
        `(PortalDataService) (getProjectDetails) Could not read the shielded project's properties: ${error?.message}`,
        LogLevel.Warning
      )
      return null
    }
  }

  /**
   * The hub's installation facts for the heartbeat of usage statistics: the channel and the
   * version of the newest installation, and how many projects, programs and parent projects the
   * hub has. `null` when the hub is out of reach.
   *
   * Nothing here is cached: no read uses `.using(...)`, so nothing lands in the browser's
   * storage. Each read has its own catch, and one that fails leaves its value out: a hub beyond
   * the list view threshold still gets its channel and version. From Installasjonslogg only
   * `InstallVersion` and `InstallChannel` are selected, and the version is cut to its three parts.
   * Usage statistics call it through the portal of the page's own hub, for a user who may manage
   * the hub, and only when the level allows a heartbeat (`requestHeartbeat`).
   */
  public async getUsageSnapshot(): Promise<TelemetryUsageSnapshot | null> {
    if (!this.isAvailable) return null
    const [installations, projects, programs, parentProjects] = await Promise.all([
      this._readForUsage('INSTALLATION_LOG', readNewestInstallation),
      this._readForUsage('PROJECTS', readItemCount),
      this._readForUsage('PROJECTS', (list) => countFlagged(list, 'GtIsProgram')),
      this._readForUsage('PROJECTS', (list) => countFlagged(list, 'GtIsParentProject'))
    ])
    return toUsageSnapshot({
      channel: installations?.[0]?.InstallChannel,
      templateVersion: installations?.[0]?.InstallVersion,
      projects,
      programs,
      parentProjects
    })
  }

  /**
   * One read of `getUsageSnapshot`, in its own catch: a read that fails, or a list that has
   * denied the user access, gives `undefined` and stops no other read.
   *
   * @param list The hub list to read
   * @param read The read, given the list
   */
  private async _readForUsage<T>(
    list: PortalDataServiceList,
    read: (list: IList) => Promise<T>
  ): Promise<T | undefined> {
    if (!this.isListAvailable(list)) return undefined
    try {
      return await read(this._getList(list))
    } catch {
      return undefined
    }
  }

  /**
   * What kind of site a site of the hub is, for usage statistics: a program, a parent project or
   * a project, from the flags of the site's row in `Prosjekter` (found by `GtSiteId`, as
   * `getProjectDetails` finds it), with the mapping every site type resolver uses
   * (`readSiteType`). A site without a row, a list the user may not read and a read that fails
   * all give `other`.
   *
   * For a bundle that holds no flags of the site itself: the Footer, and the extensions on
   * project sites. Register it as the site's resolver
   * (`registerSiteTypeResolver(siteId, () => portal.getSiteKind(siteId))`), so it runs once per
   * site and only at a level that counts usage. Not cached, as `getUsageSnapshot` is not.
   *
   * @param siteId The site's id
   */
  public getSiteKind(siteId: string): Promise<TelemetryResolvedSiteType> {
    const id = normalizeGuid(siteId)
    if (!id || !this.isListAvailable('PROJECTS')) {
      return Promise.resolve<TelemetryResolvedSiteType>('other')
    }
    return readSiteType(
      () =>
        readSiteFlags(this._getList('PROJECTS'), id).catch((error) => {
          this._handleAvailabilityError(error, 'getSiteKind', 'PROJECTS')
          throw error
        }),
      'other'
    )
  }

  /**
   * Resolves a logical list key to its configured SharePoint list on the web that holds it.
   */
  private _getList(list: PortalDataServiceList): IList {
    return this._webFor(list).lists.getByTitle(this._configuration.listNames[list])
  }

  /**
   * Whether the list is the project site's rather than the hub's: for a shielded project, and
   * while that is unresolved, when the list is not reached at all (`_webFor` throws).
   */
  private _isRoutedToProject(list: PortalDataServiceList): boolean {
    return SHIELDED_PROJECT_DATA_LISTS.includes(list) && this.shieldedProjectState !== 'none'
  }

  /**
   * The web that holds the list. A shielded project keeps its project data on its own site; while
   * that is unresolved, its project data lists are not reached at all. Every other list is on the
   * hub.
   */
  private _webFor(list: PortalDataServiceList): IWeb {
    if (!SHIELDED_PROJECT_DATA_LISTS.includes(list)) return this.web
    switch (this.shieldedProjectState) {
      case 'shielded':
        return this._sp.web
      case 'unresolved':
        throw ShieldedProjectUnresolvedError()
      default:
        return this.web
    }
  }

  /**
   * Throws when a shielded project would write to a hub list with data about every project.
   */
  private _assertWritable(list: PortalDataServiceList): void {
    if (this.isShieldedProject && SHIELDED_PROJECT_HUB_ONLY_LISTS.includes(list)) {
      throw ShieldedProjectHubListError(this._configuration.listNames[list])
    }
  }

  /**
   * Resolve the HubSiteId and Title for a given site URL.
   * Uses PnPjs to query the site and return its `HubSiteId` and `Title`.
   *
   * @param siteUrl Absolute URL of the site to resolve
   * @returns Object with hubSiteId and title, or undefined values if resolution failed
   */
  public async resolveHubSiteFromUrl(
    siteUrl: string
  ): Promise<{ hubSiteId?: string; title?: string }> {
    if (!siteUrl) return { hubSiteId: undefined, title: undefined }
    try {
      const web = Web([this.web, siteUrl])
      const site = Site([this._sp.site, siteUrl])
      const [siteInfo, webInfo] = await Promise.all([
        site.select('HubSiteId')(),
        web.select('Title')()
      ])
      const rawHubSiteId = siteInfo?.HubSiteId
      return {
        hubSiteId: rawHubSiteId ? rawHubSiteId.replace(/[{}]/g, '').toLowerCase() : undefined,
        title: webInfo?.Title ?? undefined
      }
    } catch (e) {
      console.error(e)
      return { hubSiteId: undefined, title: undefined }
    }
  }
}
