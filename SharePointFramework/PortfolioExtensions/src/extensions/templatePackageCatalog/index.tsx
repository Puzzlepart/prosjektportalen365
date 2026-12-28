import { override } from '@microsoft/decorators'
import {
  BaseListViewCommandSet,
  Command,
  IListViewCommandSetExecuteEventParameters
} from '@microsoft/sp-listview-extensibility'
import { ConsoleListener, Logger, LogLevel } from '@pnp/logging'
import { PermissionKind } from '@pnp/sp/security'
import {
  getId,
  themeColor,
  renderReact,
  unmountReact,
  whenHostMenuHasClosed
} from 'pp365-shared-library'
import { TelemetryProvider, trackError, trackUsage } from 'pp365-shared-library/lib/telemetry'
import strings from 'PortfolioExtensionsStrings'
import React from 'react'
import resource from 'SharedResources'
import { TemplatePackageCatalog } from 'components/TemplatePackageCatalog'
import { featureFlags } from 'services'
import SPDataAdapter from '../../data/SPDataAdapter'
import { startCommandSetTelemetry } from '../../helpers/commandSetTelemetry'
import { takeOpenCatalogRequest } from './openCatalogLink'
import { ITemplatePackageCatalogCommandProperties } from './types'

declare const DEBUG: boolean

const OPEN_COMMAND = 'OPEN_TEMPLATE_PACKAGE_CATALOG'

/** The command set's alias in its manifest, which usage statistics count it by. */
const TELEMETRY_COMPONENT = 'TemplatePackageCatalog'

/**
 * ListView Command Set on the Maloppsett list that opens the
 * {@link TemplatePackageCatalog} drawer ("Malpakkekatalog").
 *
 * Registered on every generic list via the CustomAction (RegistrationId 100),
 * so visibility is gated here to the Maloppsett list (locale-stable URL) and
 * to users with `ManageWeb` on the hub.
 */
export default class TemplatePackageCatalogCommandSet extends BaseListViewCommandSet<ITemplatePackageCatalogCommandProperties> {
  private _openCmd: Command
  private _placeholderId = getId('templatepackagecatalog')
  private _userAuthorized = false
  private _isConfigured = false

  @override
  public async onInit(): Promise<void> {
    Logger.subscribe(ConsoleListener())
    Logger.activeLogLevel =
      sessionStorage.getItem('DEBUG') === '1' || DEBUG ? LogLevel.Info : LogLevel.Warning
    // Persist ?showHidden=… into its session flag NOW, while the URL still
    // carries the param — modern SharePoint rewrites the query string during
    // SPA navigation, so reading it first when the drawer opens is too late.
    featureFlags.showHiddenPackages()
    // The same goes for a link that asks for the catalog (`?openCatalog=1`).
    const openRequested = takeOpenCatalogRequest()
    this._openCmd = this.tryGetCommand(OPEN_COMMAND)
    if (!this._openCmd) return
    this._openCmd.title = strings.TemplatePackageCatalogCommandTitle
    this._openCmd.iconImageUrl = this._getIcon()
    this._openCmd.visible = false

    try {
      await SPDataAdapter.configure(this.context, {
        siteId: this.context.pageContext.site.id.toString(),
        webUrl: this.context.pageContext.web.absoluteUrl
      })
      // Usage statistics, and with them the gate the catalog's own events ask (`TelemetryService`):
      // the hub's level is read through the adapter's data service, long before an action ends.
      startCommandSetTelemetry(this.context, SPDataAdapter.portalDataService)
      this._userAuthorized = await SPDataAdapter.sp.web.currentUserHasPermissions(
        PermissionKind.ManageWeb
      )
      this._isConfigured = true
    } catch (error) {
      trackError(TELEMETRY_COMPONENT, error)
      Logger.log({
        message: `(TemplatePackageCatalogCommandSet) onInit: failed to configure - ${error?.message}`,
        level: LogLevel.Warning
      })
    }

    this.context.listView.listViewStateChangedEvent.add(this, this._onListViewStateChanged)

    this._updateVisibility()
    this._openFromLink(openRequested)
  }

  /**
   * Opens the catalog for a link that asked for it (`?openCatalog=1`, as the hub's configuration
   * page links to it), under the same conditions as the command: on the Maloppsett list, for an
   * authorized admin.
   */
  private _openFromLink(requested: boolean): void {
    if (requested && this._openCmd?.visible) this._open()
  }

  /**
   * Only show the command on the Maloppsett list for authorized admins. The
   * list URL (`Lists/TemplateOptions` / `Lists/Maloppsett`) is locale-stable,
   * unlike the display title.
   */
  private _updateVisibility(): void {
    this._openCmd = this.tryGetCommand(OPEN_COMMAND)
    if (!this._openCmd) return
    const listUrl = (this.context.pageContext.list?.serverRelativeUrl ?? '').toLowerCase()
    const templateOptionsUrl = (resource.Lists_TemplateOptions_Url ?? '').toLowerCase()
    const isTemplateOptionsList =
      templateOptionsUrl.length > 0 && listUrl.endsWith(templateOptionsUrl)
    const visible = this._isConfigured && this._userAuthorized && isTemplateOptionsList
    if (this._openCmd.visible !== visible) {
      this._openCmd.visible = visible
      this.raiseOnChange()
    }
  }

  private _onListViewStateChanged = (): void => {
    const wasOnList = this._openCmd?.visible
    this._updateVisibility()
    // SharePoint may keep the command set when it navigates to the list within the page. It also
    // keeps the link's parameter, and puts it back in the address when the list is sorted or
    // filtered: that is no new request, so only the arrival at the list opens the catalog.
    const requested = takeOpenCatalogRequest()
    if (!wasOnList) this._openFromLink(requested)
  }

  @override
  public async onExecute(event: IListViewCommandSetExecuteEventParameters): Promise<void> {
    if (event.itemId !== OPEN_COMMAND) return
    // Run from SharePoint's "Mer" menu, the catalog was hidden from screen readers by SharePoint
    // as the menu closed; it opens once the menu has (WCAG 4.1.2).
    await whenHostMenuHasClosed()
    this._open()
  }

  /** Renders the catalog into its placeholder on the page. */
  private _open(): void {
    // The catalog opens in a place of its own, from SharePoint's command button, with no trigger
    // of Fluent's to give the focus back to: it goes back to the button as it closes (WCAG 2.4.3).
    const opener = document.activeElement as HTMLElement | null
    const placeholder = this._getPlaceholder()
    // The catalog's own React root: its hooks count for the command set through this provider.
    renderReact(
      React.createElement(
        TelemetryProvider,
        { component: TELEMETRY_COMPONENT },
        React.createElement(TemplatePackageCatalog, {
          context: this.context,
          catalogUrl: this.properties.catalogUrl,
          userGuideUrl: this.properties.userGuideUrl,
          featureFlagProvisioning: this.properties.featureFlagProvisioning,
          telemetryUrl: this.properties.telemetryUrl,
          onDismiss: () => this._unmount(placeholder, opener)
        })
      ),
      placeholder
    )
    trackUsage(TELEMETRY_COMPONENT, 'catalog.opened')
  }

  private _getPlaceholder(): HTMLElement {
    let placeholder = document.getElementById(this._placeholderId)
    if (placeholder === null) {
      placeholder = document.createElement('div')
      placeholder.id = this._placeholderId
      document.body.appendChild(placeholder)
    }
    return placeholder
  }

  private _unmount(placeholder: HTMLElement, opener?: HTMLElement | null): void {
    unmountReact(placeholder)
    if (opener?.isConnected) opener.focus()
  }

  private _getIcon(): string {
    const fill = (themeColor ?? '#0078d4').replace('#', '%23')
    return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z' fill='${fill}'/%3E%3C/svg%3E`
  }
}
