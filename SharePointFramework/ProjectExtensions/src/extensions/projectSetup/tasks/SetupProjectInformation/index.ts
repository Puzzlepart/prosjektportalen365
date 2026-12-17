import { stringIsNullOrEmpty } from '@pnp/core'
import _ from 'lodash'
import { format, isUnauthorizedError, ProjectPropertiesMapType } from 'pp365-shared-library'
import * as strings from 'ProjectExtensionsStrings'
import { IProjectSetupData } from 'extensions/projectSetup'
import { NO_TEMPLATE_ID } from '../../constants'
import { recordListContent } from '../../listContentRecord'
import { ITemplateRecord, recordTemplate, withEntryFlags } from '../../templateRecord'
import resource from 'SharedResources'
import { SPDataAdapter } from '../../../../data'
import { BaseTask, BaseTaskError, IBaseTaskParams } from '../@BaseTask'
import { startShielding } from '../ShieldProjectData'
import { OnProgressCallbackFunction } from '../types'

/**
 * Synchronizes local project properties and registers the project on the hub when permitted. A
 * shielded setup first makes the project's list for status reports (`startShielding`), which
 * makes the project shielded before its properties are stored, and reads the project's entry on
 * the hub, only for whether it is a program or a parent project.
 */
export class SetupProjectInformation extends BaseTask {
  private _templateParameters: Record<string, any>

  /**
   * The project's properties as they were, read before a setup without a template writes them.
   */
  private _storedProperties?: ITemplateRecord

  /**
   * The program and parent project flags of the project's entry on the hub, read in a shielded
   * setup before its properties are stored.
   */
  private _projectEntry?: Pick<ITemplateRecord, 'GtIsProgram' | 'GtIsParentProject'>

  constructor(data: IProjectSetupData) {
    super('SetupProjectInformation', data)
  }

  /** Writes local metadata, ensures hub registration and marks source idea data as synchronized. */
  public async execute(
    params: IBaseTaskParams,
    onProgress: OnProgressCallbackFunction
  ): Promise<IBaseTaskParams> {
    super.initExecute(params, onProgress)
    try {
      this._templateParameters = params.templateSchema.Parameters
      if (this.data.isShieldedProject) {
        // Before anything of the project is stored: a setup that stops later writes nothing to
        // the hub, and «Kjør oppsettveiviser» completes the shielding.
        await startShielding(params)
        this.logInformation('Made the list for status reports: the project is shielded from here')
        this._projectEntry = await this._getProjectEntry()
      }
      await this._syncPropertiesList()
      if (this.data.isShieldedProject) {
        // Not a warning: a shielded project is kept out of the hub on purpose.
        this.logInformation(strings.ShieldedProjectHubWriteSkippedLogText)
        this.onProgress(
          strings.SetupProjectInformationText,
          strings.ShieldedProjectHubWriteSkippedLogText,
          'AlignCenter',
          { message: strings.ShieldedProjectHubWriteSkippedLogText, level: 'info' }
        )
      } else if (this.data.hasHubWriteAccess === false) {
        this._logHubWriteSkipped(strings.HubWriteSkippedLogText)
      } else {
        await this._addEntryToHub()
      }
      if (
        this.data.projectData &&
        this.data.hasHubWriteAccess !== false &&
        !this.data.isShieldedProject
      ) {
        await SPDataAdapter.portalDataService.updateIdeaData(
          this.data.projectData,
          strings.IdeaDecisionStatusApprovedAndSynced
        )
      }
      return params
    } catch (error) {
      throw new BaseTaskError(this.taskName, strings.SetupProjectInformationErrorMessage, error)
    }
  }

  /**
   * Ensures the local properties schema and writes mapped project and template metadata.
   * Setup without a template uses the existing list without synchronizing content-type fields.
   */
  private async _syncPropertiesList() {
    try {
      this.onProgress(
        strings.SetupProjectInformationText,
        strings.SyncLocalProjectPropertiesListText,
        'AlignCenter'
      )
      const isNoTemplate = this.data.selectedTemplate?.id === NO_TEMPLATE_ID

      if (isNoTemplate) {
        this.onProgress(
          strings.SetupProjectInformationText,
          strings.CreatingLocalProjectPropertiesListItemText,
          'AlignCenter'
        )
        const list = this.params.web.lists.getByTitle(resource.Lists_ProjectProperties_Title)
        const propertyItems = await list.items()
        this._storedProperties = propertyItems[0]
        const properties = this._createPropertiesItem(this.params)
        if (propertyItems.length > 0) {
          await list.items.getById(1).update(properties)
        } else {
          await list.items.add(properties)
        }
      } else {
        const { list } = await this.params.portalDataService.syncList({
          url: this.params.webAbsoluteUrl,
          listName: resource.Lists_ProjectProperties_Title,
          contentTypeId: this._templateParameters.ProjectContentTypeId,
          // The portfolio finds a shielded project's properties by search, which gives the values
          // of the fields added from a site column only. The project is not shielded yet here.
          fromSiteColumns: !!this.data.isShieldedProject
        })
        this.onProgress(
          strings.SetupProjectInformationText,
          strings.CreatingLocalProjectPropertiesListItemText,
          'AlignCenter'
        )
        const projectDataProperties = await this._getProjectDataProperties()
        let properties = this._createPropertiesItem(this.params, {
          ...projectDataProperties,
          TemplateParameters: JSON.stringify(this._templateParameters)
        })
        if (this.params.properties.skipUpdateTemplateParameters) {
          properties = _.omit(properties, 'TemplateParameters')
        }
        const propertyItems = await list.items()
        const propertyItem = list.items.getById(1)
        if (propertyItems.length > 0) await propertyItem.update(properties)
        else await list.items.add(properties)
      }
    } catch (error) {
      throw error
    }
  }

  /**
   * Maps source project data to local or portfolio properties using the selected content type.
   *
   * @param useSharePointTaxonomyHiddenFields Whether taxonomy is serialized through hidden text fields.
   */
  private async _getProjectDataProperties(
    mapType = ProjectPropertiesMapType.FromPortfolioToProject,
    useSharePointTaxonomyHiddenFields = true
  ): Promise<Record<string, any>> {
    if (!this.data.projectData) return {}
    return await SPDataAdapter.getMappedProjectProperties(this.data.projectData, {
      useSharePointTaxonomyHiddenFields,
      targetListName:
        mapType === ProjectPropertiesMapType.FromPortfolioToProject &&
        resource.Lists_ProjectProperties_Title,
      mapType,
      projectContentTypeId: this._templateParameters.ProjectContentTypeId,
      customSiteFieldsGroup: this._templateParameters.CustomSiteFields,
      projectDataSync: mapType === ProjectPropertiesMapType.FromPortfolioToPortfolio
    })
  }

  /**
   * Builds project metadata, preserving earlier list-content records and omitting versions without
   * a template. Without a template the project keeps its template and program or parent status,
   * and the new extensions are added to its own. A shielded project is also a program or a parent
   * project when its entry on the hub says so.
   */
  private _createPropertiesItem(
    params: IBaseTaskParams,
    additionalProperties: Record<string, string | boolean | number> = {}
  ): Record<string, string | boolean | number> {
    const isNoTemplate = this.data.selectedTemplate?.id === NO_TEMPLATE_ID
    const properties: Record<string, string | boolean | number> = {
      Title: params.context.pageContext.web.title,
      ...withEntryFlags(
        recordTemplate(
          this.data.selectedTemplate,
          this.data.selectedExtensions ?? [],
          isNoTemplate ? this._storedProperties : undefined
        ),
        this._projectEntry
      ),
      GtProjectListContent: recordListContent(
        this.data.addedListContent,
        this.data.selectedContentConfig ?? []
      ),
      ...additionalProperties
    }
    if (!isNoTemplate) {
      properties.GtInstalledVersion = params.templateSchema.Version
      properties.GtCurrentVersion = params.templateSchema.Version
    }
    return properties
  }

  /**
   * The program and parent project flags of the project's entry in the hub's list of projects,
   * read only. A project set up before it was shielded keeps there whether it is a program or a
   * parent project, which its own properties can lack. Nothing for a project without an entry, or
   * when the entry cannot be read: the setup goes on with what the template and the project's own
   * properties say.
   */
  private async _getProjectEntry(): Promise<
    Pick<ITemplateRecord, 'GtIsProgram' | 'GtIsParentProject'> | undefined
  > {
    const groupId = this.params.context.pageContext.legacyPageContext?.groupId
    if (!groupId || !this.params.entityService) return undefined
    try {
      const entry = await this.params.entityService.getEntityItem(groupId)
      if (!entry) return undefined
      const { GtIsProgram, GtIsParentProject } = entry
      if (GtIsProgram || GtIsParentProject) {
        this.logInformation(
          "The project's entry on the hub marks it as a program or a parent project: its own properties are marked the same"
        )
      }
      return { GtIsProgram, GtIsParentProject }
    } catch (error) {
      this.logWarning(
        `Could not read the project's entry on the hub, so its program and parent flags are not taken from it: ${error?.message}`
      )
      return undefined
    }
  }

  /**
   * Creates the hub entry if the group is not registered, mapping portfolio properties when applicable.
   * Permission failures disable subsequent hub writes without aborting local setup.
   */
  private async _addEntryToHub() {
    try {
      const { pageContext } = this.params.context
      const groupId = pageContext.legacyPageContext.groupId
      const entity = await this.params.entityService.getEntityItem(groupId)
      if (entity) return
      const siteId = pageContext.site.id.toString()
      const webUrl = pageContext.web.absoluteUrl
      const isNoTemplate = this.data.selectedTemplate?.id === NO_TEMPLATE_ID
      const contentTypeId = isNoTemplate ? undefined : this._templateParameters.ProjectContentTypeId
      const projectDataProperties = isNoTemplate
        ? {}
        : await this._getProjectDataProperties(
            ProjectPropertiesMapType.FromPortfolioToPortfolio,
            false
          )
      const properties = this._createPropertiesItem(this.params, {
        GtSiteId: siteId,
        ...projectDataProperties
      })
      if (!stringIsNullOrEmpty(contentTypeId)) {
        properties.ContentTypeId = contentTypeId
      }
      await this.params.entityService.createNewEntity(groupId, webUrl, properties)
    } catch (error) {
      if (!isUnauthorizedError(error)) throw error
      // The hub can reject the entry although the access check before the setup
      // passed (or could not be made). The project site is still usable, so the
      // setup continues and the remaining tasks skip their hub writes.
      this.data.hasHubWriteAccess = false
      this._logHubWriteSkipped(
        format(
          strings.HubWriteDeniedLogText,
          `${error?.status ?? 'n/a'}, SPRequestGuid: ${
            error?.response?.headers?.get?.('sprequestguid') ?? 'n/a'
          }`
        )
      )
    }
  }

  /** Reports skipped hub registration through task logging and the advanced progress log. */
  private _logHubWriteSkipped(message: string) {
    this.logWarning(message)
    this.onProgress(strings.SetupProjectInformationText, message, 'AlignCenter', {
      message,
      level: 'warning'
    })
  }
}
