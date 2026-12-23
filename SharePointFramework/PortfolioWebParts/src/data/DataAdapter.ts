/* eslint-disable no-console */

import { WebPartContext } from '@microsoft/sp-webpart-base'
import { dateAdd, getHashCode, PnPClientStorage } from '@pnp/core'
import { Logger, LogLevel } from '@pnp/logging'
import { spfi, SPFx } from '@pnp/sp'
import {
  ISearchResult,
  ISiteUserInfo,
  PermissionKind,
  QueryPropertyValueType,
  SearchQueryInit,
  SortDirection,
  SPFI
} from '@pnp/sp/presets/all'
import * as cleanDeep from 'clean-deep'
import msGraph from 'msgraph-helper'
import * as strings from 'PortfolioWebPartsStrings'
import {
  DataSource,
  DataSourceService,
  errorWithCause,
  expandRowsPerStatusSeries,
  getAllItems,
  getPersonSearchProperties,
  getOrFetchProjectsCache,
  getUserPhoto,
  groupLatestReportBySeries,
  isBenefitOverviewCategory,
  parseScopedSiteId,
  IGraphGroup,
  IProjectDataProperties,
  invalidateProjectsCache,
  IPortalDataServiceConfiguration,
  PortalDataService,
  PortfolioOverviewView,
  ProjectColumn,
  ProjectContentColumn,
  ProjectListModel,
  sortStatusReportsLatestFirst,
  SPFxContext,
  SPProjectItem,
  SPTimelineConfigurationItem,
  TimelineConfigurationModel,
  TimelineContentModel,
  format,
  IListColumn,
  IListData,
  readProjectDataProperties
} from 'pp365-shared-library'
import resource from 'SharedResources'
import _ from 'underscore'
import { IPortfolioAggregationConfiguration } from '../components/PortfolioAggregation'
import { IPortfolioOverviewConfiguration } from '../components/PortfolioOverview/types'
import {
  Benefit,
  BenefitMeasurement,
  BenefitMeasurementIndicator,
  IdeaConfigurationModel,
  ILegacyIdeaList,
  ProgramItem,
  SPIdeaConfigurationItem
} from '../models'
import {
  findSitesAwaitingSetup,
  IGroupSiteProbe,
  IOwnedGroup,
  isMembershipCacheStale,
  selectAwaitingSetupCandidates
} from './awaitingSetup'
import * as config from './config'
import {
  addIdeaProcess,
  checkIdeaList,
  IIdeaListCheck,
  IIdeaPermissions,
  readIdea,
  readIdeaList,
  readIdeaPermissions,
  readIdeaProcesses,
  readLegacyIdeaLists,
  saveIdeaProcess
} from './ideaData'
import { fetchMergedViewData, replaceDepartmentId } from './mergedViewData'
import {
  GetPortfolioConfigError,
  IEnrichedProjectsFields,
  IFetchDataForViewItemResult,
  IHubContext,
  IPortfolioViewData,
  IPortfolioWebPartsDataAdapter,
  IProjectsAwaitingSetup,
  IProjectsData,
  PortfolioInstance
} from './types'

/**
 * Data adapter for Portfolio Web Parts.
 */
export class DataAdapter implements IPortfolioWebPartsDataAdapter {
  public portalDataService: PortalDataService
  public dataSourceService: DataSourceService
  public sp: SPFI = this._sp

  constructor(
    private _spfxContext: SPFxContext,
    private _sp: SPFI
  ) {
    this.portalDataService = new PortalDataService()
  }

  /** Initialize hub services; an already configured adapter retains its hub. */
  public async configure(
    _spfxContext?: WebPartContext,
    _configuration?: any,
    portfolio?: PortfolioInstance
  ): Promise<DataAdapter> {
    await msGraph.Init(this._spfxContext.msGraphClientFactory)
    if (this.dataSourceService && this.portalDataService.isConfigured) return this
    const configuration: IPortalDataServiceConfiguration = {
      spfxContext: this._spfxContext,
      url: portfolio?.url,
      activeLogLevel: sessionStorage.DEBUG || DEBUG ? LogLevel.Info : LogLevel.Warning
    }
    if (portfolio) {
      configuration.listNames = {
        PROJECTS: portfolio.projectListName,
        PROJECT_STATUS: portfolio.projectStatusListName,
        PROJECT_CONTENT_COLUMNS: portfolio.projectContentColumnsListName,
        PROJECT_COLUMNS: portfolio.columnsListName,
        PROJECT_COLUMN_CONFIGURATION: portfolio.columnConfigListName,
        PORTFOLIO_VIEWS: portfolio.viewsListName
      }
    }
    this.portalDataService = await this.portalDataService.configure(configuration)
    if (this.portalDataService?.web) {
      this.dataSourceService = new DataSourceService(this.portalDataService.web)
    } else {
      console.warn(
        '(DataAdapter) (configure) Portal data service has no `web` — hub site resolution may have failed. Data source operations will be unavailable.'
      )
    }
    return this
  }

  /** Load portfolio columns, views, programs and view-editing permissions. */
  public async getPortfolioConfig(): Promise<IPortfolioOverviewConfiguration> {
    try {
      const [columnConfig, columns, views, programs, viewsUrls, columnUrls, userCanAddViews] =
        await Promise.all([
          this.portalDataService.getProjectColumnConfig(),
          this.portalDataService.getProjectColumns(),
          this.portalDataService.getPortfolioOverviewViews(),
          this.portalDataService.getPrograms(ProgramItem),
          this.portalDataService.getListFormUrls('PORTFOLIO_VIEWS'),
          this.portalDataService.getListFormUrls('PROJECT_COLUMNS'),
          this.portalDataService.currentUserHasPermissionsToList(
            'PORTFOLIO_VIEWS',
            PermissionKind.AddListItems
          )
        ])
      const refiners = columns.filter((col) => col.isRefinable)
      return {
        web: this.portalDataService.web,
        columns: columns.map((col) => col.configure(columnConfig)),
        views: views.map((view) => view.configure(columns)),
        refiners,
        programs,
        viewsUrls,
        columnUrls,
        userCanAddViews,
        hubSiteId: this.portalDataService.hubSiteId
      } as IPortfolioOverviewConfiguration
    } catch (error) {
      throw GetPortfolioConfigError(error)
    }
  }

  /** Load aggregation views and columns for a category and resolved site level. */
  public async getAggregatedListConfig(
    category: string,
    level?: string
  ): Promise<IPortfolioAggregationConfiguration> {
    try {
      if (!this.portalDataService?.web) {
        throw GetPortfolioConfigError(
          new Error(
            '(DataAdapter) (getAggregatedListConfig) Portal data service is not initialized (hub site unreachable).'
          )
        )
      }

      let calculatedLevel = resource.Lists_DataSources_Level_Portfolio

      if (this.portalDataService.url !== this._spfxContext.pageContext.web.absoluteUrl) {
        calculatedLevel = resource.Lists_DataSources_Level_Project
      }

      level = level ?? calculatedLevel

      const columns: ProjectContentColumn[] = await new Promise((resolve, reject) => {
        this.portalDataService
          .fetchProjectContentColumns('PROJECT_CONTENT_COLUMNS', category, level)
          .then(resolve)
          .catch(reject)
      })

      const [views, viewsUrls, columnUrls, levels, projectColumns] = await Promise.all([
        this.fetchDataSources(category, level, columns),
        this.portalDataService.getListFormUrls('DATA_SOURCES'),
        this.portalDataService.getListFormUrls('PROJECT_CONTENT_COLUMNS'),
        this.portalDataService.web.fields
          .getByInternalNameOrTitle('GtDataSourceLevel')
          .select('Choices')(),
        this.portalDataService.getProjectColumns().catch(() => [])
      ])

      const refiners = (projectColumns ?? []).filter((col) => col.isRefinable)

      return {
        columns,
        views,
        viewsUrls,
        columnUrls,
        level,
        levels: levels?.Choices ?? [],
        refiners
      } as IPortfolioAggregationConfiguration
    } catch (error) {
      console.error(
        '(DataAdapter) (getAggregatedListConfig) Failed to load aggregated list config:',
        error
      )
      throw error instanceof Error ? GetPortfolioConfigError(error) : error
    }
  }

  /** Choose site-based or project-item-based rows using insight-group membership visibility. */
  public async fetchDataForView(
    view: PortfolioOverviewView,
    configuration: IPortfolioOverviewConfiguration,
    siteId: string
  ): Promise<IPortfolioViewData> {
    const isCurrentUserInManagerGroup = await this.isUserInGroup(
      resource.Security_SiteGroup_PortfolioInsight_Title
    )

    if (isCurrentUserInManagerGroup) {
      return await this.fetchDataForManagerView(view, configuration, siteId)
    } else {
      return await this.fetchDataForRegularView(view, configuration, siteId)
    }
  }

  /**
   * The merged view: the primary portfolio's rows, then each other portfolio's through an adapter
   * of its own against that hub, with the view's search scoped to it (`mergedViewData.ts`). A
   * portfolio that cannot be read is left out and named in `failedPortfolios`, which the overview
   * tells. It was left out in silence, and one adapter was reused for every other portfolio, whose
   * `configure` keeps the first hub it was given: from the third portfolio on, the rows were the
   * second's under the third's name.
   */
  public async fetchMergedViewData(
    view: PortfolioOverviewView,
    portfolios: PortfolioInstance[],
    primaryConfiguration: IPortfolioOverviewConfiguration
  ): Promise<IPortfolioViewData> {
    return fetchMergedViewData(
      portfolios,
      () => this.fetchDataForView(view, primaryConfiguration, primaryConfiguration.hubSiteId),
      async (portfolio) => {
        const adapter = await new DataAdapter(this._spfxContext, this._sp).configure(
          null,
          null,
          portfolio
        )
        const configuration = await adapter.getPortfolioConfig()
        const portfolioView = new PortfolioOverviewView()
        Object.assign(portfolioView, view)
        portfolioView.searchQuery = replaceDepartmentId(view.searchQuery, configuration.hubSiteId)
        return adapter.fetchDataForView(portfolioView, configuration, configuration.hubSiteId)
      },
      (portfolio, error) =>
        Logger.log({
          message: `(DataAdapter) (fetchMergedViewData) ${portfolio.title} could not be read: ${error?.message}`,
          level: LogLevel.Warning
        })
    )
  }

  /** Build one row per report series for each accessible project site. */
  public async fetchDataForRegularView(
    view: PortfolioOverviewView,
    configuration: IPortfolioOverviewConfiguration,
    siteId: string,
    siteIdProperty: string = 'GtSiteIdOWSTEXT'
  ): Promise<IPortfolioViewData> {
    const { projects, sites, statusReportsBySite, managedProperties } =
      await this._fetchDataForView(view, configuration, siteId, siteIdProperty)

    const items = sites.reduce<IFetchDataForViewItemResult[]>((acc, site) => {
      const project = projects.find((res) => res[siteIdProperty] === site.SiteId)
      const series = statusReportsBySite.get(site.SiteId)
      return acc.concat(
        expandRowsPerStatusSeries(
          (statusReport) => ({
            ...(statusReport ?? {}),
            ...(project ?? {}),
            Title: site.Title,
            Path: site?.Path,
            SPWebUrl: site?.SPWebUrl,
            SiteId: site.SiteId,
            // After the spreads, so the project's own properties cannot overwrite the report's id.
            StatusReportId: parseInt(statusReport?.ListItemId, 10) || undefined
          }),
          series,
          siteIdProperty
        )
      )
    }, [])

    return { items, managedProperties } as IPortfolioViewData
  }

  /** Build rows from project items, including projects without an accessible site result. */
  public async fetchDataForManagerView(
    view: PortfolioOverviewView,
    configuration: IPortfolioOverviewConfiguration,
    siteId: string,
    siteIdProperty: string = 'GtSiteIdOWSTEXT'
  ): Promise<IPortfolioViewData> {
    const { projects, sites, statusReportsBySite, managedProperties } =
      await this._fetchDataForView(view, configuration, siteId, siteIdProperty)

    const items = projects.reduce<IFetchDataForViewItemResult[]>((acc, project) => {
      const site = sites.find((res) => res.SiteId === project[siteIdProperty])
      const series = statusReportsBySite.get(project[siteIdProperty])
      return acc.concat(
        expandRowsPerStatusSeries(
          (statusReport) => ({
            ...(statusReport ?? {}),
            ...project,
            Path: site?.Path,
            SPWebUrl: site?.SPWebUrl,
            SiteId: project[siteIdProperty],
            // After the spreads, so the project's own properties cannot overwrite the report's id.
            StatusReportId: parseInt(statusReport?.ListItemId, 10) || undefined
          }),
          series,
          siteIdProperty
        )
      )
    }, [])

    return { items, managedProperties } as IPortfolioViewData
  }

  /**
   * Fetch items for the specified view. If the `view` has specified `searchQueries` it will use
   * `Promise.all` to fetch all queries in parallel. Otherwise it will use a single query. The
   * support for `searchQueries` is added to support program views in the portfolio overview.
   */
  private async _fetchItemsForView(view: PortfolioOverviewView, selectProperties: string[] = []) {
    if (_.isArray(view.searchQueries)) {
      const result = await Promise.all(
        view.searchQueries.map((query) =>
          this._sp.search({
            ...config.DEFAULT_SEARCH_SETTINGS,
            QueryTemplate: query,
            SelectProperties: selectProperties
          })
        )
      )
      return {
        results: _.flatten(result.map(({ PrimarySearchResults }) => PrimarySearchResults)),
        managedProperties: []
      } as const
    } else {
      const { PrimarySearchResults, RawSearchResults } = await this._sp.search({
        ...config.DEFAULT_SEARCH_SETTINGS,
        QueryTemplate: view.searchQuery,
        SelectProperties: selectProperties,
        Refiners: 'managedproperties(filter=600/0/*)'
      })
      const managedProperties = _.first(
        RawSearchResults?.PrimaryQueryResult?.RefinementResults?.Refiners ?? []
      )?.Entries?.map((entry) => entry.RefinementName)
      return { results: PrimarySearchResults, managedProperties }
    }
  }

  /**
   * Internal method for fetching data for a view. Used by `this.fetchDataForRegularView`
   * and `this.fetchDataForManagerView`. Sites and published reports are paged;
   * project rows use the view's queries and their configured row limit.
   */
  private async _fetchDataForView(
    view: PortfolioOverviewView,
    configuration: IPortfolioOverviewConfiguration,
    siteId: string,
    siteIdProperty: string = 'GtSiteIdOWSTEXT'
  ) {
    // eslint-disable-next-line prefer-const
    let [{ results: projects, managedProperties }, sites, statusReports] = await Promise.all([
      this._fetchItemsForView(view, [
        ...configuration.columns.map((f) => f.fieldName),
        // A person's card fetches the profile by the e-mail address, which the names do not hold.
        ...getPersonSearchProperties(configuration.columns),
        siteIdProperty
      ]),
      this._fetchItems(`DepartmentId:{${siteId}} contentclass:STS_Site`, [
        'Path',
        'SPWebUrl',
        'Title',
        'SiteId'
      ]),
      this._fetchItems(
        `DepartmentId:{${siteId}} ContentTypeId:0x010022252E35737A413FB56A1BA53862F6D5* (GtModerationStatusOWSCHCS:${config.MODERATION_STATUS_PUBLISHED_NO} OR GtModerationStatusOWSCHCS:${config.MODERATION_STATUS_PUBLISHED_EN})`,
        [...configuration.columns.map((f) => f.fieldName), siteIdProperty, 'ListItemId'],
        500,
        { Refiners: configuration.refiners.map((ref) => ref.fieldName).join(',') }
      )
    ])
    projects = projects.map((item) => cleanDeep({ ...item }))
    sites = sites.map((item) => cleanDeep({ ...item }))
    statusReports = sortStatusReportsLatestFirst(statusReports).map((item) =>
      cleanDeep({ ...item })
    )
    sites = sites.filter(
      (site) => projects.filter((res) => res[siteIdProperty] === site.SiteId).length === 1
    )
    const statusReportsBySite = groupLatestReportBySeries(statusReports, siteIdProperty)

    return {
      projects,
      sites,
      statusReports,
      statusReportsBySite,
      managedProperties
    } as const
  }

  /** Load project filter values and budget reports for the timeline, or empty data on failure. */
  public async fetchTimelineProjectData(timelineConfig: TimelineConfigurationModel[]) {
    try {
      const configuration = await this.getPortfolioConfig()

      const { projects, statusReports } = await this._fetchDataForView(
        configuration.views[0],
        configuration,
        this._spfxContext.pageContext.legacyPageContext.hubSiteId,
        'GtSiteIdOWSTEXT'
      )

      const data = projects.map((item) => {
        const properties = _.reduce(
          item,
          (acc, value, key) => {
            const column = _.find(configuration.refiners, { fieldName: key })
            if (column) {
              acc[column.internalName] = value
            }
            return acc
          },
          []
        )

        return {
          siteId: item?.['GtSiteIdOWSTEXT'],
          properties
        }
      })

      const reports = statusReports
        .filter((report) => !parseScopedSiteId(report?.['GtSiteIdOWSTEXT']).scopeKey)
        .map((report) => ({
          siteId: parseScopedSiteId(report?.['GtSiteIdOWSTEXT']).siteId,
          costsTotal: report?.['GtCostsTotalOWSCURR'],
          budgetTotal: report?.['GtBudgetTotalOWSCURR']
        }))
        .filter(Boolean)

      const configElement = _.find(timelineConfig, {
        title: resource.TimelineConfiguration_Project_Title
      })

      return { data, reports, configElement, columns: configuration.refiners }
    } catch (error) {
      console.warn('(DataAdapter) (fetchTimelineProjectData) Failed to load timeline data:', error)
      return { data: [], reports: [], configElement: undefined, columns: [] }
    }
  }

  /** Map configured portfolio-visible timeline items, tolerating lists without GtTag. */
  public async fetchTimelineContentItems(timelineConfig: TimelineConfigurationModel[]) {
    const baseFields = [
      'Title',
      'GtTimelineTypeLookup/Title',
      'GtStartDate',
      'GtEndDate',
      'GtBudgetTotal',
      'GtCostsTotal',
      'GtDescription',
      'GtSiteIdLookup/Title',
      'GtSiteIdLookup/GtSiteId'
    ]

    let timelineItems: any[]
    try {
      timelineItems = await getAllItems(
        this._sp.web.lists
          .getByTitle(resource.Lists_TimelineContent_Title)
          .items.select(...baseFields, 'GtTag')
          .expand('GtSiteIdLookup', 'GtTimelineTypeLookup')
      )
    } catch {
      timelineItems = await getAllItems(
        this._sp.web.lists
          .getByTitle(resource.Lists_TimelineContent_Title)
          .items.select(...baseFields)
          .expand('GtSiteIdLookup', 'GtTimelineTypeLookup')
      )
    }

    return timelineItems
      .map((item) => {
        const type = item.GtTimelineTypeLookup?.Title
        const config = _.find(timelineConfig, (col) => col.title === type)
        if (item.GtSiteIdLookup?.Title && config?.showElementPortfolio) {
          return new TimelineContentModel(
            item.GtSiteIdLookup?.GtSiteId,
            item.GtSiteIdLookup?.Title,
            item.Title,
            type,
            item.GtStartDate,
            item.GtEndDate,
            item.GtDescription,
            item.GtTag,
            item.GtBudgetTotal,
            item.GtCostsTotal
          ).usingConfig(config)
        }
      })
      .filter(Boolean)
  }

  /** Read timeline element configurations from the current web. */
  public async fetchTimelineConfiguration() {
    const timelineConfig = await this._sp.web.lists
      .getByTitle(resource.Lists_TimelineConfiguration_Title)
      .items.select(...new SPTimelineConfigurationItem().fields)()
    return timelineConfig.map((item) => new TimelineConfigurationModel(item)).filter(Boolean)
  }

  /** Map dated deliveries from a data source when their timeline type is portfolio-visible. */
  public async fetchTimelineAggregatedContent(
    configItemTitle: string,
    dataSourceName: string,
    timelineConfig: TimelineConfigurationModel[]
  ) {
    const config = _.find(
      timelineConfig,
      (col) =>
        col.title === (configItemTitle ?? resource.TimelineConfiguration_ProjectDelivery_Title)
    )
    if (config?.showElementPortfolio) {
      const projectDeliveries = await (async () => {
        try {
          const deliveries = await this.fetchItemsWithSource(
            dataSourceName ?? resource.Lists_DataSources_Category_ProjectDeliveries_All,
            [
              'Title',
              'GtDeliveryDescriptionOWSMTXT',
              'GtDeliveryStartTimeOWSDATE',
              'GtDeliveryEndTimeOWSDATE',
              'GtTagOWSCHCS'
            ]
          )
          return deliveries.filter(
            (delivery) => delivery.GtDeliveryStartTimeOWSDATE && delivery.GtDeliveryEndTimeOWSDATE
          ) as any[]
        } catch (error) {
          throw error
        }
      })()

      return (projectDeliveries as any[])
        .map<TimelineContentModel>((item: any) =>
          new TimelineContentModel(
            item.SiteId,
            item.SiteTitle,
            item.Title,
            config?.title ?? configItemTitle,
            item.GtDeliveryStartTimeOWSDATE,
            item.GtDeliveryEndTimeOWSDATE,
            item.GtDeliveryDescriptionOWSMTXT,
            item.GtTagOWSCHCS
          ).usingConfig(config)
        )
        .filter(Boolean)
    } else return []
  }

  /** Search for hub-associated sites in the requested order, excluding the hub itself. */
  public async fetchProjectSites(
    rowLimit: number,
    sortProperty: 'Created' | 'Title',
    sortDirection: SortDirection
  ): Promise<ISearchResult[]> {
    const hubSiteId = this._spfxContext.pageContext.legacyPageContext.hubSiteId
    const { PrimarySearchResults } = await this._sp.search({
      Querytext: `DepartmentId:{${hubSiteId}} contentclass:STS_Site`,
      TrimDuplicates: false,
      RowLimit: rowLimit,
      SelectProperties: ['Title', 'Path', 'SPWebUrl', 'SiteId', 'Created'],
      SortList: [
        {
          Property: sortProperty,
          Direction: sortDirection
        }
      ],
      Properties: [
        {
          Name: 'EnableDynamicGroups',
          Value: {
            BoolVal: true,
            QueryPropertyValueTypeIndex: QueryPropertyValueType.BooleanType
          }
        }
      ]
    })
    return PrimarySearchResults.filter((site) => hubSiteId !== site.SiteId)
  }

  /**
   * Combine project items with personas, group membership, site access and template images.
   */
  private _combineResultData(
    { items, sites, memberOfGroups, users }: IProjectsData,
    primaryUserField?: string,
    secondaryUserField?: string,
    templateMap?: Map<string, string>
  ): ProjectListModel[] {
    const getUserById = (id?: number) => users.find((user) => user.Id === id)

    const getUserFromField = (item: any, field?: string) => {
      if (!field) return undefined
      const value = item[`${field}Id`] ?? item[field]
      const userId = Array.isArray(value) ? _.first(_.sortBy(value, (num) => num)) : value
      return getUserById(userId)
    }

    const createUserPersona = (user: ISiteUserInfo | undefined, role?: string | undefined) => {
      if (!user) {
        return { role }
      }
      return {
        name: user.Title,
        email: user.Email,
        // The small picture, fetched by the browser for the projects that show (D66).
        image: { src: getUserPhoto(user.Email, 'S'), loading: 'lazy' as const },
        role
      }
    }

    return items
      .map((item) => {
        const primaryUser = primaryUserField && getUserFromField(item, primaryUserField)
        const secondaryUser = secondaryUserField && getUserFromField(item, secondaryUserField)
        const group = _.find(memberOfGroups, (grp) => grp.id === item.GtGroupId)

        const itemWithTemplate = item as any
        if (templateMap && item.GtProjectTemplate) {
          itemWithTemplate.TemplateImageUrl = templateMap.get(item.GtProjectTemplate)
        }

        const model = new ProjectListModel(group?.displayName ?? item.Title, itemWithTemplate)
        model.isUserMember = !!group
        model.hasUserAccess = _.any(sites, (site) => site.SiteId === item.GtSiteId)
        model.primaryUser = createUserPersona(primaryUser, primaryUserField)
        model.secondaryUser = createUserPersona(secondaryUser, secondaryUserField)
        return model
      })
      .filter(Boolean)
  }

  /**
   * Builds the Projects list `select` field list from `SPProjectItem` plus
   * any user-configured persona / display field overrides.
   */
  private _buildProjectItemsSelectFields(fields?: IEnrichedProjectsFields): string[] {
    const selectFields = [...Object.keys(new SPProjectItem())]
    if (fields?.primaryUserField) selectFields.push(`${fields.primaryUserField}Id`)
    if (fields?.secondaryUserField) selectFields.push(`${fields.secondaryUserField}Id`)
    if (fields?.primaryField) selectFields.push(fields.primaryField)
    if (fields?.secondaryField) selectFields.push(fields.secondaryField)
    return _.uniq(selectFields)
  }

  /**
   * The types of the Projects list's `Gt` fields on the hub `sp` reaches, by internal name, read
   * once per hub and kept beside the list's items (`getOrFetchProjectsCache`). `undefined` when
   * they cannot be read, or none came back.
   */
  private async _fetchProjectListFieldTypes(
    sp: SPFI,
    hubSiteId: string
  ): Promise<Record<string, string> | undefined> {
    try {
      const types = await getOrFetchProjectsCache('items', `${hubSiteId}_fields`, async () => {
        const fields = await sp.web.lists
          .getByTitle(resource.Lists_Projects_Title)
          .fields.select('InternalName', 'TypeAsString')
          .filter("startswith(InternalName,'Gt')")<
          { InternalName: string; TypeAsString: string }[]
        >()
        return fields.reduce<Record<string, string>>(
          (byName, { InternalName, TypeAsString }) => ({ ...byName, [InternalName]: TypeAsString }),
          {}
        )
      })
      return _.isEmpty(types) ? undefined : types
    } catch (error) {
      Logger.log({
        message: `(DataAdapter) could not read the fields of the Projects list: ${error?.message}`,
        level: LogLevel.Warning
      })
      return undefined
    }
  }

  /**
   * The fields of `selectFields` the hub's Projects list can give. The web parts' panes offer
   * every project column, and one the list does not have (the status and budget columns), or a
   * person column asked for by name, fails the whole query with a 400: such a field is left out,
   * and the rest is shown. A `Gt` field is kept when the list has it and it is not a person or
   * lookup field, a `…Id` when the list has that person or lookup field, and any other field
   * (`Title`, `Id`) as it is. When the list's fields cannot be read, only `SPProjectItem`'s
   * fields are selected.
   */
  private async _selectProjectListFields(
    sp: SPFI,
    hubSiteId: string,
    selectFields: string[]
  ): Promise<string[]> {
    const types = await this._fetchProjectListFieldTypes(sp, hubSiteId)
    if (!types) return this._buildProjectItemsSelectFields()
    const isLookup = (field: string) => /^(Lookup|User)(Multi)?$/.test(types[field])
    return selectFields.filter(
      (field) =>
        !/^Gt/.test(field) ||
        (field in types && !isLookup(field)) ||
        (/Id$/.test(field) && isLookup(field.slice(0, -2)))
    )
  }

  /**
   * Fetches the raw Projects list items. Shared across webparts on the same
   * page via `getOrFetchProjectsCache`. The cache key includes a hash of the
   * sorted select fields so callers with different field configurations
   * don't stomp on each other — e.g. a lightweight caller that primes the
   * cache with baseline fields wouldn't cause a later `fetchEnrichedProjects`
   * request with extra user/display fields to receive incomplete items.
   */
  private async _fetchProjectItems(
    siteId: string,
    fields?: IEnrichedProjectsFields
  ): Promise<any[]> {
    const list = this._sp.web.lists.getByTitle(resource.Lists_Projects_Title)
    const selectFields = await this._selectProjectListFields(
      this._sp,
      siteId,
      this._buildProjectItemsSelectFields(fields)
    )
    const fieldsHash = getHashCode(selectFields.slice().sort().join(','))
    return getOrFetchProjectsCache('items', `${siteId}_${fieldsHash}`, () =>
      getAllItems(list.items.select(...selectFields))
    )
  }

  private async _fetchProjectSites(siteId: string): Promise<ISearchResult[]> {
    return getOrFetchProjectsCache('sites', siteId, () =>
      this._fetchItems(`DepartmentId:${siteId} contentclass:STS_Site`, ['Title', 'SiteId'])
    )
  }

  /**
   * Fetches project-level refiner values via search, keyed by siteId. Mirrors
   * `ProjectTimeline.fetchTimelineProjectData` so components showing child
   * items (risks, benefits) can join each item to its parent project's filter
   * values. Search sidesteps SP REST quirks (user fields needing `$expand`,
   * taxonomy columns, unknown-column rejections).
   *
   * The query reuses the portfolio's first view — its `ContentTypeId` clause
   * targets the project-properties items where `GtProject*` managed properties
   * actually live (site-level results don't have them populated).
   *
   * Refiners with non-alphanumeric `fieldName` (e.g. a literal `"-"`) are
   * dropped — SP search silently returns null for _all_ requested properties
   * if any `SelectProperties` entry is invalid.
   *
   * @returns Map from `GtSiteIdOWSTEXT` to a record keyed by `internalName`
   */
  public async fetchProjectRefinerValues(
    refiners: ProjectColumn[]
  ): Promise<Map<string, Record<string, any>>> {
    const hubSiteId = this._spfxContext.pageContext.legacyPageContext.hubSiteId
    const isValidManagedProperty = (name: string | undefined) =>
      Boolean(name) && /^[A-Za-z_][A-Za-z0-9_]*$/.test(name)
    const uniqueRefiners = _.uniq(
      refiners.filter((r) => isValidManagedProperty(r.fieldName) && r.internalName)
    )
    if (uniqueRefiners.length === 0 || !hubSiteId) return new Map()

    const siteIdProperty = 'GtSiteIdOWSTEXT'
    const selectProperties = _.uniq([...uniqueRefiners.map((r) => r.fieldName), siteIdProperty])

    const portfolioConfig = await this.getPortfolioConfig()
    const queryTemplate =
      portfolioConfig?.views?.[0]?.searchQuery ??
      `DepartmentId:{${hubSiteId}} contentclass:STS_Site`

    const results = await getOrFetchProjectsCache('refiners', hubSiteId, () =>
      this._fetchItems(queryTemplate, selectProperties)
    )

    const map = new Map<string, Record<string, any>>()
    for (const item of results) {
      const itemSiteId = (item as any)[siteIdProperty]
      if (!itemSiteId) continue
      const properties: Record<string, any> = {}
      for (const refiner of uniqueRefiners) {
        const value = (item as any)[refiner.fieldName]
        if (value !== undefined && value !== null && value !== '') {
          properties[refiner.internalName] = value
        }
      }
      map.set(itemSiteId, properties)
    }
    return map
  }

  private async _fetchProjectMemberOfGroups(siteId: string): Promise<IGraphGroup[]> {
    return getOrFetchProjectsCache('memberOf', siteId, () => this.fetchMemberGroups())
  }

  private async _fetchProjectSiteUsers(siteId: string): Promise<ISiteUserInfo[]> {
    return getOrFetchProjectsCache('users', siteId, () =>
      this._sp.web.siteUsers.select('Id', 'Title', 'Email')()
    )
  }

  /**
   * Builds the template map used to decorate items with a `TemplateImageUrl`.
   * Falls back to an empty map if the Maloppsett list isn't available.
   */
  private async _fetchTemplateMap(): Promise<Map<string, string>> {
    const templateMap = new Map<string, string>()
    try {
      const templates = await this._sp.web.lists
        .getByTitle(resource.Lists_TemplateOptions_Title)
        .items.select('Title', 'TemplateImageUrl')()
      templates.forEach((template) => {
        if (template.Title && template.TemplateImageUrl) {
          templateMap.set(template.Title, template.TemplateImageUrl)
        }
      })
    } catch (error) {
      console.warn(
        'Could not fetch template images from Maloppsett list. TemplateImageUrl field may not exist.',
        error
      )
    }
    return templateMap
  }

  /** Load title-sorted projects with personas, membership and access; exclude closed unless requested. */
  public async fetchEnrichedProjects(
    fields?: IEnrichedProjectsFields
  ): Promise<ProjectListModel[]> {
    const siteId = this._spfxContext.pageContext.site.id.toString()

    const [templateMap, items, sites, memberOfGroups, users] = await Promise.all([
      this._fetchTemplateMap(),
      this._fetchProjectItems(siteId, fields),
      this._fetchProjectSites(siteId),
      this._fetchProjectMemberOfGroups(siteId),
      this._fetchProjectSiteUsers(siteId)
    ])

    const result: IProjectsData = { items, sites, memberOfGroups, users }
    let projects = this._combineResultData(
      result,
      fields?.primaryUserField,
      fields?.secondaryUserField,
      templateMap
    )
    if (!fields?.includeClosed) {
      projects = projects.filter(
        (m) =>
          m.lifecycleStatus !== strings.LifecycleStatus_Completed &&
          m.lifecycleStatus !== strings.LifecycleStatus_Closed
      )
    }
    projects = projects.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''))
    return projects
  }

  /**
   * The sites created for a project, in groups the current user owns, that the setup has not been
   * run on, as projects marked `isAwaitingSetup`. The owned groups come from Microsoft Graph, so
   * a new site is found before the search index knows it. Resolves none when the lookup fails:
   * the project list shows without them.
   *
   * The same groups tell whether the cached memberships are older than a project of the user's.
   * They are then dropped, and `membershipStale` tells the caller to fetch the projects again.
   */
  public async fetchProjectsAwaitingSetup(
    maxAgeDays: number,
    fields?: IEnrichedProjectsFields
  ): Promise<IProjectsAwaitingSetup> {
    if (!(maxAgeDays > 0)) return { projects: [], membershipStale: false }
    let membershipStale = false
    try {
      const hubSiteId = this._spfxContext.pageContext.site.id.toString()
      const [items, groups, memberOfGroups] = await Promise.all([
        this._fetchProjectItems(hubSiteId, fields),
        msGraph.Get<IOwnedGroup[]>('/me/ownedObjects/$/microsoft.graph.group', [
          'id',
          'displayName',
          'createdDateTime',
          'groupTypes'
        ]),
        this._fetchProjectMemberOfGroups(hubSiteId)
      ])
      const projectGroupIds = items.map((item) => item.GtGroupId)
      membershipStale = isMembershipCacheStale(
        groups ?? [],
        projectGroupIds,
        (memberOfGroups ?? []).map((group) => group.id)
      )
      if (membershipStale) invalidateProjectsCache('memberOf', hubSiteId)
      const candidates = selectAwaitingSetupCandidates(groups ?? [], projectGroupIds, maxAgeDays)
      const sites = await findSitesAwaitingSetup(candidates, hubSiteId, (groupId) =>
        this._probeGroupSite(groupId)
      )
      const projects = sites.map((site) => {
        const model = new ProjectListModel(site.title, {
          GtSiteId: site.siteId,
          GtGroupId: site.groupId,
          GtSiteUrl: site.url
        })
        model.isAwaitingSetup = true
        model.isUserMember = true
        model.hasUserAccess = true
        return model
      })
      return { projects, membershipStale }
    } catch (error) {
      Logger.log({
        message: `(DataAdapter) could not look up projects awaiting setup: ${error?.message}`,
        level: LogLevel.Warning
      })
      return { projects: [], membershipStale }
    }
  }

  /**
   * Read a group's site: its URL from SharePoint's group site manager (Microsoft Graph's
   * `groups/{id}/sites/root` needs `Sites.Read.All`, which the solution does not ask for), then
   * its hub association and the custom actions on its web.
   *
   * @returns Nothing when the group has no ready site
   */
  private async _probeGroupSite(groupId: string): Promise<IGroupSiteProbe | undefined> {
    const status = await this._sp.groupSiteManager.getSiteStatus(groupId)
    // 2 is `Ready`: a site still being provisioned has no URL to read from.
    if (status?.SiteStatus !== 2 || !status?.SiteUrl) return undefined
    const sp = spfi(status.SiteUrl).using(SPFx(this._spfxContext))
    const site = await sp.site.select('Id', 'HubSiteId')<{ Id: string; HubSiteId: string }>()
    const customActions =
      await sp.web.userCustomActions.select('ClientSideComponentId')<
        { ClientSideComponentId?: string }[]
      >()
    return {
      url: status.SiteUrl,
      siteId: site.Id,
      hubSiteId: site.HubSiteId,
      customActionComponentIds: customActions.map((action) => action.ClientSideComponentId ?? '')
    }
  }

  /**
   * Lightweight projects fetch for callers that only need Projects list data
   * (e.g. ProjectTimeline). Shares the items cache with
   * {@link fetchEnrichedProjects}; membership and access are false and personas
   * have no user data because those datasets are not fetched.
   */
  public async fetchProjects(fields?: IEnrichedProjectsFields): Promise<ProjectListModel[]> {
    const siteId = this._spfxContext.pageContext.site.id.toString()

    const [templateMap, items] = await Promise.all([
      this._fetchTemplateMap(),
      this._fetchProjectItems(siteId, fields)
    ])

    const result: IProjectsData = { items, sites: [], memberOfGroups: [], users: [] }
    let projects = this._combineResultData(result, undefined, undefined, templateMap)
    if (!fields?.includeClosed) {
      projects = projects.filter(
        (m) =>
          m.lifecycleStatus !== strings.LifecycleStatus_Completed &&
          m.lifecycleStatus !== strings.LifecycleStatus_Closed
      )
    }
    projects = projects.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''))
    return projects
  }

  /** Load a single project's card data, caching its hub-specific fields for 30 minutes. */
  public async fetchEnrichedProject(
    siteId: string,
    hubContext?: IHubContext,
    fields?: IEnrichedProjectsFields
  ): Promise<ProjectListModel> {
    const localStore = new PnPClientStorage().local

    const spfxHubContext = hubContext?.spfxContext || this._spfxContext
    const spHub = hubContext ? spfi(hubContext.hubSiteUrl).using(SPFx(spfxHubContext)) : this._sp
    const hubSiteId = hubContext?.hubSiteId ?? this._spfxContext.pageContext.site.id.toString()

    const list = spHub.web.lists.getByTitle(resource.Lists_Projects_Title)
    const selectFields = await this._selectProjectListFields(
      spHub,
      hubSiteId,
      this._buildProjectItemsSelectFields(fields)
    )

    // The fields are part of the key: a field chosen in the card's pane shows on the next load,
    // not when the cached project expires.
    const fieldsHash = getHashCode(selectFields.slice().sort().join(','))
    const cacheKey = hubContext
      ? `pp365_fetchenrichedproject_${siteId}_hub_${hubContext.hubSiteId}_${fieldsHash}`
      : `pp365_fetchenrichedproject_${siteId}_${fieldsHash}`

    let templates = []
    try {
      templates = await spHub.web.lists
        .getByTitle(resource.Lists_TemplateOptions_Title)
        .items.select('Title', 'TemplateImageUrl')()
    } catch (error) {
      console.warn(
        'Could not fetch template images from Maloppsett list. TemplateImageUrl field may not exist.',
        error
      )
    }

    const [items, sites, memberOfGroups, users] = await localStore.getOrPut(
      cacheKey,
      async () =>
        await Promise.all([
          getAllItems(list.items.select(...selectFields).filter(`GtSiteId eq '${siteId}'`)),
          this._fetchItems(`SiteId:${siteId} contentclass:STS_Site`, ['Title', 'SiteId']),
          this.fetchMemberGroups(),
          spHub.web.siteUsers.select('Id', 'Title', 'Email')()
        ]),
      dateAdd(new Date(), 'minute', 30)
    )

    const templateMap = new Map<string, string>()
    templates.forEach((template) => {
      if (template.Title && template.TemplateImageUrl) {
        templateMap.set(template.Title, template.TemplateImageUrl)
      }
    })

    const result: IProjectsData = {
      items,
      sites,
      memberOfGroups,
      users
    }
    // Without the person fields no person was found: the card showed «Ikke satt» since 1.12.0.
    const projects = this._combineResultData(
      result,
      fields?.primaryUserField,
      fields?.secondaryUserField,
      templateMap
    )
    const project = _.first(projects)
    return project
  }

  /**
   * Fetches groups where the user is a member from the Graph
   * using `msgraph-helper`. Resolves an empty array if the
   * request fails (see https://github.com/Puzzlepart/prosjektportalen365/issues/908).
   */
  private fetchMemberGroups() {
    return new Promise<IGraphGroup[]>((resolve) => {
      msGraph
        .Get<IGraphGroup[]>(
          '/me/memberOf/$/microsoft.graph.group',
          ['id', 'displayName'],

          "groupTypes/any(a:a%20eq%20'unified')"
        )
        .then((value) => resolve(value))
        .catch(() => resolve([]))
    })
  }

  /** Apply a view's OData project filter, or return undefined when no project filter applies. */
  public async fetchProjectsByDataSource(
    configuration?: IPortfolioAggregationConfiguration,
    dataSource?: string
  ): Promise<any[]> {
    const odataQuery = (configuration?.views || []).find((v) => v.title === dataSource)?.odataQuery
    // Returns `undefined` (not `[]`) when there is no OData query on the
    // data source — the reducer interprets `undefined` as "don't filter
    // items by the projects list", while `[]` would filter everything out.
    if (!odataQuery || dataSource?.includes(`(${strings.ProjectLevel})`)) {
      return undefined
    }
    return await this._sp.web.lists
      .getByTitle(resource.Lists_Projects_Title)
      .items.filter(`${odataQuery}`)<any[]>()
  }

  /** Check whether the current user can view the named group's membership. */
  public async isUserInGroup(groupName: string): Promise<boolean> {
    try {
      const [siteGroup] = await this._sp.web.siteGroups
        .select('CanCurrentUserViewMembership', 'Title')
        .filter(`Title eq '${groupName}'`)()
      return siteGroup && siteGroup['CanCurrentUserViewMembership']
    } catch (error) {
      return false
    }
  }

  /**
   * Page through all search results, adding the source URL and identity fields.
   */
  private async _fetchItems(
    queryTemplate: string,
    selectProperties: string[],
    batchSize = 500,
    additionalQuery: Record<string, any> = {}
  ): Promise<ISearchResult[]> {
    const query: SearchQueryInit = {
      QueryTemplate: `${queryTemplate}`,
      Querytext: '*',
      RowLimit: batchSize,
      TrimDuplicates: false,
      SelectProperties: [...selectProperties, 'Path', 'SPWebURL', 'SiteTitle', 'UniqueID'],
      ...additionalQuery
    }
    const { PrimarySearchResults, TotalRows } = await this._sp.search(query)
    const results = [...PrimarySearchResults]
    while (results.length < TotalRows) {
      const response = await this._sp.search({ ...query, StartRow: results.length })
      results.push(...response.PrimarySearchResults)
    }
    return results
  }

  /** Join benefits, indicators and newest-first measurements into indicator rows. */
  public async fetchBenefitItemsWithSource(
    dataSource: DataSource,
    selectProperties: string[]
  ): Promise<any> {
    const results: any[] = await this._fetchItems(dataSource.searchQuery, [
      ...config.DEFAULT_GAINS_PROPERTIES,
      ...selectProperties
    ])

    const benefits = results
      .filter((res) => res?.ContentTypeID?.indexOf(config.CONTENT_TYPE_ID_BENEFITS) === 0)
      .map((res) => new Benefit(res))

    const measurements = results
      .filter((res) => res?.ContentTypeID?.indexOf(config.CONTENT_TYPE_ID_MEASUREMENTS) === 0)
      .map((res) => new BenefitMeasurement(res))
      .sort((a, b) => b.Date.getTime() - a.Date.getTime())

    const indicators = results
      .filter((res) => res?.ContentTypeID?.indexOf(config.CONTENT_TYPE_ID_INDICATORS) === 0)
      .map((res) => {
        const indicator = new BenefitMeasurementIndicator(res)
          .setMeasurements(measurements)
          .setBenefit(benefits)
        return indicator
      })
      .filter((i) => i.Benefit)

    const items = indicators.map((i) => {
      const benefit = i.Benefit
      const measurements = i.Measurements
      const firstMeasurement = _.first(i.Measurements)

      const item = {
        ..._.pick(firstMeasurement?.Properties ?? {}, _.identity),
        ..._.pick(benefit?.Properties ?? {}, _.identity),
        Title: benefit?.Title,
        GtGainsResponsible: benefit?.Responsible,
        GtGainsOwner: benefit?.Owner,
        MeasurementIndicator: i.Title,
        GtMeasurementUnitOWSCHCS: i.Unit,
        GtStartValueOWSNMBR: i.StartValue,
        GtDesiredValueOWSNMBR: i.DesiredValue,
        LastMeasurementValue: firstMeasurement?.Value,
        MeasurementAchievement: JSON.stringify({
          Achievement: firstMeasurement?.Achievement,
          AchievementDisplay: firstMeasurement?.AchievementDisplay,
          TrendIcon: firstMeasurement?.TrendIcon
        }),
        Measurements: JSON.stringify(
          measurements?.map((m) => {
            return {
              Title: i.Title,
              Value: m.Value,
              ValueDisplay: m.ValueDisplay,
              Comment: m.Comment,
              Achievement: m.Achievement,
              AchievementDisplay: m.AchievementDisplay,
              DateDisplay: m.DateDisplay,
              Date: m.Date,
              TrendIcon: m.TrendIcon
            }
          })
        )
      }
      return item
    })

    return items
  }

  /** Read a named data source, using benefit joins for benefit-overview categories. */
  public async fetchItemsWithSource(
    dataSourceName: string,
    selectProperties: string[]
  ): Promise<any[]> {
    let items: any[]

    try {
      if (!this.dataSourceService) {
        throw new Error(format(strings.DataSourceError, dataSourceName))
      }
      const dataSrc = await this.dataSourceService.getByName(dataSourceName)
      if (!dataSrc) {
        throw new Error(format(strings.DataSourceNotFound, dataSourceName))
      }
      const dataSrcProperties = [
        ...(dataSrc.columns.map((col) => col.fieldName) || []),
        // A person's card fetches the profile by the e-mail address, which the names do not hold.
        ...getPersonSearchProperties(dataSrc.columns)
      ]
      const uniqueProperties = _.uniq([...selectProperties, ...dataSrcProperties])
      // A page made before 1.14.0 names a data source that has the category's earlier name.
      const isBenefitOverview = isBenefitOverviewCategory(dataSrc.category)
      const propertiesToSelect = isBenefitOverview
        ? uniqueProperties
        : [...uniqueProperties, 'FileExtension', 'ServerRedirectedURL']
      if (isBenefitOverview) {
        items = await this.fetchBenefitItemsWithSource(dataSrc, propertiesToSelect)
      } else {
        items = await this._fetchItems(dataSrc.searchQuery, propertiesToSelect)
      }
      return items
    } catch (error) {
      // The cause keeps what SharePoint answered, for usage statistics to count the failure by.
      throw errorWithCause(`${format(strings.DataSourceError, dataSourceName)}  ${error}`, error)
    }
  }

  /** Read data sources for a category and optional level. */
  public async fetchDataSources(
    category: string,
    level?: string,
    columns?: ProjectContentColumn[]
  ): Promise<DataSource[]> {
    try {
      if (!this.dataSourceService) {
        throw new Error(format(strings.DataSourceCategoryError, category))
      }
      return await this.dataSourceService.getByCategory(category, level, columns)
    } catch (error) {
      throw errorWithCause(format(strings.DataSourceCategoryError, category), error)
    }
  }

  /**
   * Every idea process on the hub, one per row in Idékonfigurasjon (`readIdeaProcesses`).
   *
   * @param listName The configuration list's title
   */
  public getIdeaProcesses(
    listName: string = resource.Lists_Idea_Configuration_Title
  ): Promise<IdeaConfigurationModel[]> {
    return readIdeaProcesses(this._sp.web, listName)
  }

  /**
   * The idea list of a process on one list, through the shared list read (`readIdeaList`).
   *
   * @param process The process
   */
  public getIdeaProcessData(process: IdeaConfigurationModel): Promise<IListData> {
    return readIdeaList(process, {
      web: this._sp.web,
      portalDataService: this.portalDataService,
      termStoreWeb: this._sp.web
    })
  }

  /**
   * The old lists of a pair not moved yet, for the module's links to them
   * (`readLegacyIdeaLists`).
   *
   * @param process The process
   */
  public getLegacyIdeaLists(process: IdeaConfigurationModel): Promise<ILegacyIdeaList[]> {
    return readLegacyIdeaLists(this._sp.web, process)
  }

  /**
   * What the user may do in a process's list: add ideas, and edit every idea (`readIdeaPermissions`,
   * D34).
   *
   * @param process The process
   */
  public getIdeaPermissions(process: IdeaConfigurationModel): Promise<IIdeaPermissions> {
    return readIdeaPermissions(this._sp.web, process)
  }

  /**
   * One idea, read again after the module saved it (`readIdea`).
   *
   * @param process The process
   * @param id The idea's id
   * @param columns The list's columns, as the list read gave them
   */
  public getIdea(
    process: IdeaConfigurationModel,
    id: number,
    columns: IListColumn[]
  ): Promise<Record<string, any>> {
    return readIdea(process, id, columns, {
      web: this._sp.web,
      portalDataService: this.portalDataService,
      termStoreWeb: this._sp.web
    })
  }

  /**
   * An idea's row in Prosjektdata, for the module's form (D39), read as the project setup reads
   * it (`readProjectDataProperties`): the fields of the row's content type with their values.
   *
   * @param id The row's id
   */
  public getProjectData(id: number): Promise<IProjectDataProperties> {
    return readProjectDataProperties(id, {
      web: this._sp.web,
      portalDataService: this.portalDataService,
      locale: this._spfxContext.pageContext.cultureInfo.currentUICultureName.toLowerCase()
    })
  }

  /**
   * Saves a process's settings to its row in Idékonfigurasjon (`saveIdeaProcess`, D43).
   *
   * @param listName Idékonfigurasjon's title
   * @param id The process's row
   * @param item The row's fields
   */
  public saveIdeaProcess(
    listName: string,
    id: number,
    item: Partial<SPIdeaConfigurationItem>
  ): Promise<void> {
    return saveIdeaProcess(this._sp.web, listName, id, item)
  }

  /**
   * Adds a process to Idékonfigurasjon, and gives its row's id (`addIdeaProcess`, D43).
   *
   * @param listName Idékonfigurasjon's title
   * @param item The row's fields
   */
  public addIdeaProcess(listName: string, item: Partial<SPIdeaConfigurationItem>): Promise<number> {
    return addIdeaProcess(this._sp.web, listName, item)
  }

  /**
   * Checks a process's list as a list made by hand must be (`checkIdeaList`, D42).
   *
   * @param listTitle The list's title
   */
  public checkIdeaList(listTitle: string): Promise<IIdeaListCheck> {
    return checkIdeaList(this._sp.web, listTitle)
  }
}
