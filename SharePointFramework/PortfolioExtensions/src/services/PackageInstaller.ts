import { ListViewCommandSetContext } from '@microsoft/sp-listview-extensibility'
import { FunctionListener, Logger, LogLevel } from '@pnp/logging'
import '@pnp/sp/webs'
import '@pnp/sp/lists'
import '@pnp/sp/fields'
import '@pnp/sp/folders'
import '@pnp/sp/files'
import '@pnp/sp/items'
import { TEMPLATE_PACKAGE_STORE_FOLDER, errorWithStatus, format } from 'pp365-shared-library'
import strings from 'PortfolioExtensionsStrings'
import resource from 'SharedResources'
import SPDataAdapter from 'data/SPDataAdapter'
import {
  ICatalogPackage,
  ICompatibilityReport,
  IInstallProgress,
  IInstallStep,
  InstallStepKey,
  InstallStepStatus,
  IPackageManifest
} from 'models'
import { CompatibilityService } from './CompatibilityService'
import { featureFlags } from './featureFlags'
import { TemplateOptionsService } from './TemplateOptionsService'
import { isNewerVersion } from './version'

/**
 * Folder (under the hub Template Library) where imported project-level
 * provisioning assets are stored for later use by the setup wizard.
 * Shared constant — the document template selector (ProjectExtensions)
 * excludes this folder from its listing.
 */
const PACKAGE_STORE_FOLDER = TEMPLATE_PACKAGE_STORE_FOLDER

/**
 * Routes every PnP `Logger` line (sp-js-provisioning's per-field / per-content-type /
 * per-list / per-term output, plus our own) into the grouped advanced log while an
 * import is running, and its Error lines to each list `collectErrors` holds open.
 * Subscribed once; a no-op until an import sets `_logCapture` (cleared again when the
 * import ends) or `collectErrors` runs.
 */
let _logCapture: ((message: string, level: 'info' | 'warning' | 'error') => void) | undefined
const _errorCollectors = new Set<string[]>()
let _logCaptureSubscribed = false
function ensureLogCaptureSubscribed(): void {
  if (_logCaptureSubscribed) return
  _logCaptureSubscribed = true
  Logger.subscribe(
    FunctionListener((entry) => {
      if ((!_logCapture && _errorCollectors.size === 0) || !entry || !entry.message) return
      const level =
        entry.level === LogLevel.Error
          ? 'error'
          : entry.level === LogLevel.Warning
            ? 'warning'
            : 'info'
      // Drop the redundant catalog prefix (and the optional cloud marker) so the
      // leading "(Handler):" stays first — that's what the advanced log groups on.
      const message = `${entry.message}`.replace(
        /^\(TemplatePackageCatalog\)\s*(\(Cloud\)\s*)?/,
        ''
      )
      if (level === 'error') _errorCollectors.forEach((errors) => errors.push(message))
      _logCapture?.(message, level)
    })
  )
}

/**
 * Runs `apply` and returns the error lines the PnP `Logger` got meanwhile. sp-js-provisioning
 * logs what it could not apply (a site column, a list field, a content type binding, a data
 * row) as an error and goes on, so `applyTemplate` resolves after a partial result. The lines
 * still reach an import's advanced log (`_logCapture`).
 */
async function collectErrors(apply: () => Promise<unknown>): Promise<string[]> {
  ensureLogCaptureSubscribed()
  const errors: string[] = []
  _errorCollectors.add(errors)
  try {
    await apply()
  } finally {
    _errorCollectors.delete(errors)
  }
  return errors
}

/** Package, host context and progress/conflict callbacks for a local import. */
export interface IPackageInstallOptions {
  package: ICatalogPackage
  context: ListViewCommandSetContext
  featureFlagProvisioning?: boolean
  /**
   * Existing Maloppsett item id when updating an already-imported package.
   */
  existingItemId?: number
  onProgress: (progress: IInstallProgress) => void
  /**
   * Invoked when the pre-import compatibility check finds conflicts. Resolve
   * `true` to continue (each conflict is handled as its resolution says, see
   * `ConflictResolution`) or `false` to cancel the import. When omitted, the
   * import proceeds as if confirmed.
   */
  onConflicts?: (report: ICompatibilityReport) => Promise<boolean>
}

/** Whether an import completed and which provisioning errors were logged. */
export interface IPackageImportResult {
  /**
   * `false` when the import stopped before writing to the hub: cancelled at the
   * compatibility prompt, or a taxonomy package without term store access.
   */
  completed: boolean
  /**
   * The error lines sp-js-provisioning logged while provisioning the hub (see
   * `collectErrors`). The import still completes after them, with the status `warning`.
   */
  errors: string[]
}

/** Taxonomy opt-out and conflict confirmation for cloud-template hub provisioning. */
export interface ICloudPublishOptions {
  /**
   * Command-set property gating the taxonomy provisioning step — same opt-out
   * semantics as the import flow (see {@link featureFlags.enableTaxonomyProvisioning}).
   */
  featureFlagProvisioning?: boolean
  /**
   * Invoked when the pre-publish compatibility check finds conflicts. Resolve
   * `true` to continue (each conflict is handled as its resolution says, see
   * `ConflictResolution`) or `false` to cancel. When omitted, publishing
   * proceeds as if confirmed.
   */
  onConflicts?: (report: ICompatibilityReport) => Promise<boolean>
}

/** Resolved package metadata, completion state and errors from cloud-template provisioning. */
export interface ICloudPublishResult {
  /** `false` when the admin cancelled at the compatibility prompt — nothing was written. */
  completed: boolean
  /**
   * `true` when the package ships taxonomy but the step was skipped because
   * the feature flag is off.
   */
  taxonomySkipped: boolean
  /**
   * The locale-resolved package manifest, so the caller can enrich the
   * Maloppsett item (e.g. `provisioning.projectPhaseTermSetId`).
   */
  manifest: IPackageManifest
  /**
   * Locale-resolved name/description for the Maloppsett item (set when the
   * manifest carries a `provisioning.localized` variant matching the hub
   * language) — same source `runImport` feeds to `upsertImported`.
   */
  localizedName?: string
  localizedDescription?: string
  /**
   * The error lines sp-js-provisioning logged while provisioning the hub
   * dependencies (see `collectErrors`); empty when nothing failed.
   */
  errors: string[]
}

/**
 * Mode A — download a `.pppkg`, validate it, then either:
 *
 * - **Extension packages** (`type: extension`): add the extension provisioning
 *   file(s) to the hub **Prosjekttillegg** (Project Extensions) library with
 *   their title/description. Nothing is written to Maloppsett — it is up to the
 *   admin whether to later link the extension to a template there.
 * - **Template/content packages**: provision the hub via the same
 *   `sp-js-provisioning` `WebProvisioner.applyTemplate` flow the template dialog
 *   uses, store the project-level assets for the wizard, and write the Maloppsett
 *   item. The provisioner's taxonomy step runs by default and can be disabled per environment — see
 *   {@link featureFlags.enableTaxonomyProvisioning}. The same flag and
 *   Term Store pre-check also gate the taxonomy step of
 *   {@link provisionCloudTemplateHubDependencies} (Mode B publish).
 */
export class PackageInstaller {
  /** Imports a package while reporting progress; cancellation and reachability failures return incomplete. */
  public static async runImport(options: IPackageInstallOptions): Promise<IPackageImportResult> {
    const { package: pkg, context, featureFlagProvisioning, existingItemId, onProgress } = options
    const isExtension = pkg.type === 'extension'

    const steps: IInstallStep[] = (
      isExtension
        ? [
            InstallStepKey.Download,
            InstallStepKey.Unzip,
            InstallStepKey.ValidateManifest,
            InstallStepKey.CheckVersion,
            InstallStepKey.Extensions
          ]
        : [
            InstallStepKey.Download,
            InstallStepKey.Unzip,
            InstallStepKey.ValidateManifest,
            InstallStepKey.CheckVersion,
            InstallStepKey.CheckCompatibility,
            InstallStepKey.ProvisionHub,
            InstallStepKey.Taxonomy,
            InstallStepKey.Extensions,
            InstallStepKey.ListContent,
            InstallStepKey.StoreProjectTemplate,
            InstallStepKey.UpdateTemplateOptions
          ]
    ).map((key) => ({ key, status: 'pending' as InstallStepStatus }))

    const progress: IInstallProgress = { steps, status: 'running', log: [] }
    const emit = () => onProgress({ ...progress, steps: steps.map((s) => ({ ...s })) })
    const setStatus = (key: InstallStepKey, status: InstallStepStatus, detail?: string) => {
      const step = steps.find((s) => s.key === key)
      if (step) {
        step.status = status
        if (detail !== undefined) step.detail = detail
      }
      if (status === 'running') progress.currentStep = key
      emit()
    }
    const STEP_GROUP: Partial<Record<InstallStepKey, string>> = {
      [InstallStepKey.Download]: strings.CatalogStepDownload,
      [InstallStepKey.ValidateManifest]: strings.CatalogStepValidateManifest,
      [InstallStepKey.CheckCompatibility]: strings.CatalogStepCheckCompatibility,
      [InstallStepKey.ProvisionHub]: strings.CatalogStepProvisionHub,
      [InstallStepKey.Taxonomy]: strings.CatalogStepTaxonomy,
      [InstallStepKey.Extensions]: strings.CatalogStepExtensions,
      [InstallStepKey.ListContent]: strings.CatalogStepListContent,
      [InstallStepKey.StoreProjectTemplate]: strings.CatalogStepStoreProjectTemplate,
      [InstallStepKey.UpdateTemplateOptions]: strings.CatalogStepUpdateTemplateOptions
    }
    // Attribute a terminal error to the last active log group.
    let lastGroup: string | undefined
    const addLog = (
      key: InstallStepKey,
      message: string,
      level: 'info' | 'warning' | 'error' = 'info'
    ) => {
      const group = STEP_GROUP[key] ?? `${key}`
      lastGroup = group
      progress.log.push({ group, message, level })
      emit()
    }
    // Mirror every provisioning log line (each field, content type, list, view,
    // term, folder, …) into the advanced log, grouped by its handler type (the
    // leading "(Type):" of the message). Throttle the re-render so a chatty
    // template doesn't stall the UI.
    ensureLogCaptureSubscribed()
    let emitScheduled = false
    _logCapture = (message, level) => {
      const match = /^\(([^)]+)\)\s*:?\s*([\s\S]*)$/.exec(message)
      const group = match ? match[1] : strings.CatalogStepProvisionHub
      lastGroup = group
      progress.log.push({ group, message: (match && match[2]) || message, level })
      if (emitScheduled) return
      emitScheduled = true
      setTimeout(() => {
        emitScheduled = false
        emit()
      }, 150)
    }

    emit()
    try {
      setStatus(InstallStepKey.Download, 'running')
      const buffer = await PackageInstaller._download(pkg.downloadUrl)
      setStatus(InstallStepKey.Download, 'done')
      addLog(InstallStepKey.Download, strings.CatalogLogDownloaded)

      setStatus(InstallStepKey.Unzip, 'running')
      const zip = await PackageInstaller._unzip(buffer)
      setStatus(InstallStepKey.Unzip, 'done')

      setStatus(InstallStepKey.ValidateManifest, 'running')
      const baseManifest = await PackageInstaller._readManifest(zip)
      // Bilingual packages ship per-locale provisioning variants; pick the one
      // matching the hub language so the right hub template, list content and
      // Maloppsett name/description are used (falls back to the base/nb-NO).
      const locale = PackageInstaller._detectLocale(context)
      const { manifest, localizedName, localizedDescription } = PackageInstaller._applyLocale(
        baseManifest,
        locale
      )
      setStatus(InstallStepKey.ValidateManifest, 'done')
      addLog(
        InstallStepKey.ValidateManifest,
        format(strings.CatalogLogManifestValidated, manifest.name, manifest.version)
      )

      setStatus(InstallStepKey.CheckVersion, 'running')
      const versionDetail = await PackageInstaller._checkVersion(manifest)
      setStatus(InstallStepKey.CheckVersion, 'done', versionDetail)

      if (isExtension) {
        // Extensions are added to the hub Prosjekttillegg library only. Nothing
        // is written to Maloppsett — linking to a template is a later, manual
        // admin choice.
        setStatus(InstallStepKey.Extensions, 'running')
        const added = await PackageInstaller._addProjectExtensions(zip, manifest)
        added.forEach((e) =>
          addLog(InstallStepKey.Extensions, format(strings.CatalogLogExtensionAdded, e.name))
        )
        setStatus(
          InstallStepKey.Extensions,
          'done',
          format(strings.CatalogStepExtensionsDetail, added.length)
        )
        progress.status = 'success'
        progress.currentStep = undefined
        emit()
        return { completed: true, errors: [] }
      }

      // Pre-import compatibility check: detect conflicts with existing hub
      // objects (content types, site fields, lists, extensions, taxonomy). On
      // conflicts, let the caller confirm; if cancelled, abort before any write.
      setStatus(InstallStepKey.CheckCompatibility, 'running')
      const report = await CompatibilityService.check(zip, manifest, featureFlagProvisioning)
      if (report.hasConflicts) {
        const detail = format(strings.CatalogStepCheckCompatibilityDetail, report.conflicts.length)
        setStatus(InstallStepKey.CheckCompatibility, 'running', detail)
        addLog(InstallStepKey.CheckCompatibility, detail, 'warning')
        const proceed = options.onConflicts ? await options.onConflicts(report) : true
        if (!proceed) {
          setStatus(InstallStepKey.CheckCompatibility, 'error', strings.CatalogImportCancelled)
          progress.status = 'error'
          progress.error = strings.CatalogImportCancelled
          progress.currentStep = undefined
          emit()
          return { completed: false, errors: [] }
        }
        setStatus(InstallStepKey.CheckCompatibility, 'done', detail)
      } else {
        setStatus(InstallStepKey.CheckCompatibility, 'done')
      }

      // Taxonomy is the only feature-flag-gated part. When enabled, the hub
      // schema's `Taxonomy` part is provisioned by the sp-js-provisioning
      // Taxonomy handler as part of `applyTemplate` below; when disabled, it is
      // stripped from the schema so the handler skips it.
      const enableTaxonomy = featureFlags.enableTaxonomyProvisioning({
        featureFlagProvisioning
      })

      // A package that ships taxonomy is provisioned over CSOM (ProcessQuery, not
      // JSOM since sp-js-provisioning 1.6.0) by the Taxonomy handler (which runs
      // first in `applyTemplate` below). Pre-gate only on
      // Term Store *reachability* here — true write capability can't be probed
      // up front (the REST term-store write API is blocked on OAuth-only
      // tenants; see SPDataAdapter.hasTermStorePermission). A genuine permission
      // failure therefore surfaces fast from the provisioning step itself,
      // before any other hub objects are created. Packages without taxonomy
      // don't need the check.
      const packageHasTaxonomy =
        enableTaxonomy && (await PackageInstaller._hasTaxonomy(zip, manifest))
      const termStoreReachable = packageHasTaxonomy
        ? await SPDataAdapter.hasTermStorePermission()
        : false
      if (packageHasTaxonomy && !termStoreReachable) {
        setStatus(InstallStepKey.ProvisionHub, 'error', strings.CatalogTaxonomyPermissionBlocked)
        progress.status = 'error'
        progress.error = strings.CatalogTaxonomyPermissionBlocked
        progress.currentStep = undefined
        emit()
        return { completed: false, errors: [] }
      }

      setStatus(InstallStepKey.ProvisionHub, 'running')
      const errors = await PackageInstaller._provisionHub(
        zip,
        manifest,
        context,
        enableTaxonomy,
        report
      )
      // What failed is in the advanced log already; the import goes on, as the
      // provisioning did, and ends as a warning.
      if (errors.length > 0) {
        progress.provisionErrors = errors.length
        setStatus(
          InstallStepKey.ProvisionHub,
          'warning',
          format(strings.CatalogStepProvisionHubErrorsDetail, errors.length)
        )
      } else {
        setStatus(InstallStepKey.ProvisionHub, 'done')
      }
      addLog(InstallStepKey.ProvisionHub, strings.CatalogLogHubProvisioned)

      // An enabled-but-no-taxonomy package makes the Taxonomy step a no-op
      // success; a genuine term-store write failure is reported by ProvisionHub.
      setStatus(
        InstallStepKey.Taxonomy,
        enableTaxonomy ? 'done' : 'skipped',
        enableTaxonomy ? undefined : strings.CatalogStepSkippedFeatureFlag
      )
      if (packageHasTaxonomy) addLog(InstallStepKey.Taxonomy, strings.CatalogLogTaxonomyApplied)
      else if (!enableTaxonomy)
        addLog(InstallStepKey.Taxonomy, strings.CatalogStepSkippedFeatureFlag)

      let extensionItems: Array<{ extensionId: string; itemId: number; name: string }> = []
      setStatus(InstallStepKey.Extensions, 'running')
      if ((manifest.provisioning?.extensions?.length ?? 0) > 0) {
        extensionItems = await PackageInstaller._addProjectExtensions(zip, manifest)
        extensionItems.forEach((e) =>
          addLog(InstallStepKey.Extensions, format(strings.CatalogLogExtensionAdded, e.name))
        )
        setStatus(
          InstallStepKey.Extensions,
          'done',
          format(strings.CatalogStepExtensionsDetail, extensionItems.length)
        )
      } else {
        setStatus(InstallStepKey.Extensions, 'skipped')
      }

      // Create the List Content (Listeinnhold) configs on the hub (if any) and
      // collect their item ids, so the Maloppsett item below can link them via
      // ListContentConfigLookup. Requires the source lists to already exist —
      // they are provisioned by the hub template in ProvisionHub above.
      let listContentItems: Array<{ title: string; itemId: number }> = []
      setStatus(InstallStepKey.ListContent, 'running')
      if ((manifest.provisioning?.listContent?.length ?? 0) > 0) {
        listContentItems = await PackageInstaller._addListContentConfigs(manifest)
        listContentItems.forEach((l) =>
          addLog(InstallStepKey.ListContent, format(strings.CatalogLogListContentAdded, l.title))
        )
        setStatus(
          InstallStepKey.ListContent,
          'done',
          format(strings.CatalogStepListContentDetail, listContentItems.length)
        )
      } else {
        setStatus(InstallStepKey.ListContent, 'skipped')
      }

      setStatus(InstallStepKey.StoreProjectTemplate, 'running')
      const stored = await PackageInstaller._storeProjectFiles(zip, manifest)
      setStatus(InstallStepKey.StoreProjectTemplate, stored ? 'done' : 'skipped')
      if (stored) addLog(InstallStepKey.StoreProjectTemplate, strings.CatalogLogStored)

      setStatus(InstallStepKey.UpdateTemplateOptions, 'running')
      await TemplateOptionsService.upsertImported(pkg, existingItemId, {
        projectContentTypeId: manifest.provisioning?.projectContentTypeId,
        projectStatusContentTypeId: manifest.provisioning?.projectStatusContentTypeId,
        projectPhaseTermSetId: manifest.provisioning?.projectPhaseTermSetId,
        extensionItemIds: extensionItems.map((e) => e.itemId),
        listContentItemIds: listContentItems.map((l) => l.itemId),
        icon: manifest.icon,
        name: localizedName,
        description: localizedDescription
      })
      setStatus(InstallStepKey.UpdateTemplateOptions, 'done')
      addLog(InstallStepKey.UpdateTemplateOptions, strings.CatalogLogTemplateOptionsUpdated)

      progress.status = errors.length > 0 ? 'warning' : 'success'
      progress.currentStep = undefined
      emit()
      return { completed: true, errors }
    } catch (error) {
      const running = steps.find((s) => s.status === 'running')
      if (running) {
        running.status = 'error'
        running.detail = error?.message
      }
      progress.log.push({
        group: lastGroup ?? (STEP_GROUP[InstallStepKey.ProvisionHub] as string),
        message: error?.message ?? strings.CatalogInstallErrorTitle,
        level: 'error'
      })
      progress.status = 'error'
      progress.error = error?.message
      emit()
      throw error
    } finally {
      _logCapture = undefined
    }
  }

  private static async _download(url: string): Promise<ArrayBuffer> {
    const response = await fetch(url, { method: 'GET' })
    if (!response.ok) {
      // With the status on it, so that usage statistics count the failed install by its code.
      throw errorWithStatus(
        format(strings.CatalogDownloadError, `${response.status} ${response.statusText}`),
        response.status
      )
    }
    return response.arrayBuffer()
  }

  private static async _unzip(buffer: ArrayBuffer): Promise<any> {
    const JSZipModule = (await import('jszip')).default
    return JSZipModule.loadAsync(buffer)
  }

  private static async _readManifest(zip: any): Promise<IPackageManifest> {
    const file = zip.file('manifest.json')
    if (!file) throw new Error(strings.CatalogManifestMissing)
    let manifest: IPackageManifest
    try {
      manifest = JSON.parse(await file.async('string'))
    } catch {
      throw new Error(strings.CatalogManifestInvalidJson)
    }
    if (!manifest.id || !manifest.version || !manifest.type) {
      throw new Error(strings.CatalogManifestMissingFields)
    }
    return manifest
  }

  /**
   * Detect the hub's language as a BCP-47 locale (matching the keys of
   * `manifest.provisioning.localized`). Uses the site LCID (1044 → `nb-NO`,
   * 1033 → `en-US`), falling back to the UI culture, then `nb-NO`.
   */
  private static _detectLocale(context: ListViewCommandSetContext): string {
    const lcid = context?.pageContext?.web?.language
    if (lcid === 1033) return 'en-US'
    if (lcid === 1044) return 'nb-NO'
    const ui =
      context?.pageContext?.cultureInfo?.currentUICultureName ||
      context?.pageContext?.cultureInfo?.currentCultureName ||
      ''
    return /^en/i.test(ui) ? 'en-US' : 'nb-NO'
  }

  /**
   * Resolve the effective manifest for a locale. When
   * `provisioning.localized[locale]` exists, its `hubTemplate`/`template`/
   * `extensions`/`listContent` override the base provisioning and its
   * `name`/`description` are returned for the Maloppsett item. Without a match
   * the base manifest is returned unchanged (so single-language packages are
   * unaffected).
   */
  private static _applyLocale(
    manifest: IPackageManifest,
    locale: string
  ): {
    manifest: IPackageManifest
    localizedName?: string
    localizedDescription?: string
  } {
    const loc = manifest.provisioning?.localized?.[locale]
    if (!loc) return { manifest }
    const provisioning = {
      ...manifest.provisioning,
      ...(loc.hubTemplate ? { hubTemplate: loc.hubTemplate } : {}),
      ...(loc.template ? { template: loc.template } : {}),
      ...(loc.extensions ? { extensions: loc.extensions } : {}),
      ...(loc.listContent ? { listContent: loc.listContent } : {})
    }
    return {
      manifest: { ...manifest, provisioning },
      localizedName: loc.name,
      localizedDescription: loc.description
    }
  }

  /**
   * Compares `minPPVersion` against the installed version. Throws when the
   * installation is too old; returns a warning detail when the installed
   * version is unknown (allow-with-warning).
   */
  private static async _checkVersion(manifest: IPackageManifest): Promise<string | undefined> {
    if (!manifest.minPPVersion) return undefined
    const installed = await SPDataAdapter.getInstalledPPVersion()
    if (!installed) {
      return `(?) ${manifest.minPPVersion}`
    }
    if (isNewerVersion(manifest.minPPVersion, installed)) {
      throw new Error(format(strings.CatalogMinVersionError, manifest.minPPVersion))
    }
    return undefined
  }

  /**
   * Whether the package's hub template declares taxonomy content (a term group
   * and/or term sets). Used to pre-gate the import and publish flows on
   * term-store permission.
   */
  private static async _hasTaxonomy(zip: any, manifest: IPackageManifest): Promise<boolean> {
    const hubTemplate = manifest.provisioning?.hubTemplate
    if (!hubTemplate) return false
    const file = zip.file(hubTemplate)
    if (!file) return false
    try {
      const schema = JSON.parse(await file.async('string'))
      const taxonomy = schema?.Taxonomy
      return !!(taxonomy && ((taxonomy.TermSets?.length ?? 0) > 0 || taxonomy.TermGroup))
    } catch {
      return false
    }
  }

  /**
   * Apply the package's hub template to the hub web.
   *
   * @returns The error lines sp-js-provisioning logged (see `collectErrors`)
   */
  private static async _provisionHub(
    zip: any,
    manifest: IPackageManifest,
    context: ListViewCommandSetContext,
    includeTaxonomy: boolean,
    report?: ICompatibilityReport
  ): Promise<string[]> {
    const hubTemplate = manifest.provisioning?.hubTemplate
    if (!hubTemplate) return []
    const file = zip.file(hubTemplate)
    if (!file) {
      throw new Error(format(strings.CatalogHubTemplateMissing, hubTemplate))
    }
    let schema = JSON.parse(await file.async('string'))
    // Gate the (sp-js-provisioning) Taxonomy handler: strip the Taxonomy part
    // when the feature flag is off so term-store provisioning is skipped.
    if (!includeTaxonomy && schema.Taxonomy) {
      delete schema.Taxonomy
    }
    // Strip the content types and term sets the admin chose to skip (an id owned
    // by a different object, or a field reference the hub lacks), so those hub
    // objects are left untouched and the rest still provisions. Since
    // sp-js-provisioning 1.6.0 a field reference the hub lacks no longer aborts
    // applyTemplate: the engine leaves that link out with an error and links the
    // rest. Site columns and list fields stay: sp-js-provisioning updates
    // them in place and logs what it leaves alone (see CompatibilityService).
    if (report?.hasConflicts) {
      schema = CompatibilityService.stripConflicts(schema, report)
    }
    // Lazy import keeps sp-js-provisioning out of the command-set entrypoint.
    const { WebProvisioner } = await import('sp-js-provisioning')
    const provisioner = new WebProvisioner(SPDataAdapter.portalDataService.web).setup({
      spfxContext: context,
      logging: { prefix: '(TemplatePackageCatalog)', activeLogLevel: LogLevel.Info }
    } as any)
    return collectErrors(() =>
      provisioner.applyTemplate(schema, null, (handler) => {
        Logger.log({
          message: `(PackageInstaller) provisionHub: applying handler ${handler}`,
          level: LogLevel.Info
        })
      })
    )
  }

  /**
   * Provision a cloud template's **hub dependencies** when it is published as a
   * cloud template ("Tilgjengeliggjør som skymal", admin context) — the same
   * hub provisioning a full import performs, minus project-level content.
   *
   * Applies the (locale-resolved) `hub-template.json` filtered to what belongs
   * on the hub: `SiteFields`, `ContentTypes`, the content-type **bindings** to
   * existing hub lists, hub configuration rows (`DataRows` entries that are not
   * list-content sources — e.g. Prosjektkolonner / Statusseksjoner rows) and,
   * feature-flag gated exactly like the import flow, `Taxonomy`. List-content
   * source lists are dropped — their rows and folder structures are project
   * content pulled straight from the `.pppkg` at project-setup time. The same
   * pre-flight compatibility check as the import flow runs against the applied
   * subset (`options.onConflicts` decides whether to continue). What
   * sp-js-provisioning could not apply comes back as `errors`.
   */
  public static async provisionCloudTemplateHubDependencies(
    pkg: ICatalogPackage,
    context: ListViewCommandSetContext,
    options: ICloudPublishOptions = {}
  ): Promise<ICloudPublishResult> {
    const buffer = await PackageInstaller._download(pkg.downloadUrl)
    const zip = await PackageInstaller._unzip(buffer)
    const baseManifest = await PackageInstaller._readManifest(zip)
    // Same locale resolution as the import flow, so bilingual packages publish
    // the hub template (and exclude the list-content sources) matching the hub
    // language.
    const locale = PackageInstaller._detectLocale(context)
    const { manifest, localizedName, localizedDescription } = PackageInstaller._applyLocale(
      baseManifest,
      locale
    )
    const result: ICloudPublishResult = {
      completed: true,
      taxonomySkipped: false,
      manifest,
      localizedName,
      localizedDescription,
      errors: []
    }
    const hubTemplate = manifest.provisioning?.hubTemplate
    if (!hubTemplate) return result
    const file = zip.file(hubTemplate)
    if (!file) {
      // A declared-but-missing hub template is a broken package — fail loudly
      // like the import flow does, instead of "publishing" with zero hub deps.
      throw new Error(format(strings.CatalogHubTemplateMissing, hubTemplate))
    }
    const schema = JSON.parse(await file.async('string'))

    const filtered: Record<string, any> = {}
    if (schema.SiteFields?.length) filtered.SiteFields = schema.SiteFields
    if (schema.ContentTypes?.length) filtered.ContentTypes = schema.ContentTypes
    // Lists: keep the content-type **binding** entries (the Prosjekter /
    // Prosjektstatus / Prosjektdata bindings) and hub configuration rows
    // (`DataRows` entries the import flow also writes to existing hub lists).
    // Drop list-content sources — their rows/folders are project content
    // delivered from the .pppkg at setup time — and standalone project
    // lists/document libraries (no bindings, no rows), which must not be
    // created on the hub.
    const listContentSources = new Set(
      (manifest.provisioning?.listContent ?? []).map((entry) => entry.sourceList)
    )
    const hubLists = (schema.Lists ?? []).filter((list: any) => {
      if (listContentSources.has(list.Title)) return false
      const hasBindings =
        Array.isArray(list.ContentTypeBindings) && list.ContentTypeBindings.length > 0
      return (hasBindings && !list.DataRows) || !!list.DataRows
    })
    if (hubLists.length) filtered.Lists = hubLists

    // Taxonomy is provisioned just like a full import: gated by the same
    // feature flag, pre-checked for Term Store reachability (see runImport for
    // why this is a read probe only).
    const enableTaxonomy = featureFlags.enableTaxonomyProvisioning({
      featureFlagProvisioning: options.featureFlagProvisioning
    })
    const schemaHasTaxonomy = !!(
      schema.Taxonomy &&
      ((schema.Taxonomy.TermSets?.length ?? 0) > 0 || schema.Taxonomy.TermGroup)
    )
    if (schemaHasTaxonomy && enableTaxonomy) {
      if (!(await SPDataAdapter.hasTermStorePermission())) {
        throw new Error(strings.CatalogTaxonomyPermissionBlocked)
      }
      filtered.Taxonomy = schema.Taxonomy
    } else if (schemaHasTaxonomy) {
      result.taxonomySkipped = true
    }

    if (!filtered.SiteFields && !filtered.ContentTypes && !filtered.Lists && !filtered.Taxonomy) {
      return result
    }

    // Same pre-flight conflict check as the import flow, scoped to the subset
    // publish actually applies (bundled extensions are not touched here).
    const report = await CompatibilityService.check(
      zip,
      manifest,
      options.featureFlagProvisioning,
      { schema: filtered, includeExtensions: false }
    )
    let schemaToApply: Record<string, any> = filtered
    if (report.hasConflicts) {
      const proceed = options.onConflicts ? await options.onConflicts(report) : true
      if (!proceed) {
        result.completed = false
        return result
      }
      schemaToApply = CompatibilityService.stripConflicts(filtered, report)
    }

    const { WebProvisioner } = await import('sp-js-provisioning')
    const provisioner = new WebProvisioner(SPDataAdapter.portalDataService.web).setup({
      spfxContext: context,
      logging: { prefix: '(TemplatePackageCatalog) (Cloud)', activeLogLevel: LogLevel.Info }
    } as any)
    result.errors = await collectErrors(() =>
      provisioner.applyTemplate(schemaToApply, null, (handler) => {
        Logger.log({
          message: `(PackageInstaller) provisionCloudTemplateHubDependencies: applying handler ${handler}`,
          level: LogLevel.Info
        })
      })
    )
    return result
  }

  /**
   * Best-effort: persist the project-level provisioning assets (template,
   * extensions, content) into a folder under the hub Template Library so the
   * setup wizard can use them later. Non-critical — returns false on failure.
   */
  private static async _storeProjectFiles(zip: any, manifest: IPackageManifest): Promise<boolean> {
    try {
      const web = SPDataAdapter.portalDataService.web
      const root = await web.lists
        .getByTitle(resource.Lists_TemplateLibrary_Title)
        .rootFolder.select('ServerRelativeUrl')()
      const baseUrl = `${root.ServerRelativeUrl}/${PACKAGE_STORE_FOLDER}`
      await PackageInstaller._ensureFolder(web, root.ServerRelativeUrl, PACKAGE_STORE_FOLDER)
      await PackageInstaller._ensureFolder(web, baseUrl, manifest.id)
      const folderUrl = `${baseUrl}/${manifest.id}`

      const relativePaths: string[] = []
      if (manifest.provisioning?.template) relativePaths.push(manifest.provisioning.template)
      for (const ext of manifest.provisioning?.extensions ?? []) relativePaths.push(ext.file)
      for (const item of manifest.content?.items ?? []) relativePaths.push(item.sourceFile)

      let storedAny = false
      for (const relativePath of relativePaths) {
        const zipFile = zip.file(relativePath)
        if (!zipFile) continue
        // These entries are provisioning JSON (template/extension/content), so
        // decoding as text is safe. Binary assets are not expected here and
        // would be corrupted by the string read.
        const content = await zipFile.async('string')
        const fileName = relativePath.split('/').pop() as string
        await web
          .getFolderByServerRelativePath(folderUrl)
          .files.addUsingPath(fileName, content, { Overwrite: true })
        storedAny = true
      }
      return storedAny
    } catch (error) {
      Logger.log({
        message: `(PackageInstaller) storeProjectFiles failed: ${error?.message}`,
        level: LogLevel.Warning
      })
      return false
    }
  }

  /**
   * Upload the package's extension provisioning file(s) into the hub
   * **Prosjekttillegg** (Project Extensions) document library, setting the
   * `Title` and description (`GtDescription`) on each, plus `GtExtensionDefault`
   * from the manifest's `defaultSelected`, and `GtExtensionLocked` from `locked`
   * when the manifest declares it (a locked extension linked to the template is
   * always applied for that template and hidden in the wizard; leaving `locked`
   * out keeps whatever lock the item already has), and `GtShieldsProjectData` from
   * `shieldsProjectData` in the same way. Re-import overwrites the file by name.
   * Returns the created/updated Prosjekttillegg items so a template's Maloppsett
   * entry can link them via `GtProjectExtensions` (Utvidelser).
   */
  private static async _addProjectExtensions(
    zip: any,
    manifest: IPackageManifest
  ): Promise<Array<{ extensionId: string; itemId: number; name: string }>> {
    const extensions = manifest.provisioning?.extensions ?? []
    if (extensions.length === 0) {
      throw new Error(strings.CatalogNoProjectExtensions)
    }
    const web = SPDataAdapter.portalDataService.web
    if (extensions.some((ext) => ext.shieldsProjectData)) {
      await PackageInstaller._requireShieldingColumn()
    }
    const rootFolder = await web.lists
      .getByTitle(resource.Lists_ProjectExtensions_Title)
      .rootFolder.select('ServerRelativeUrl')()
    const folderUrl = rootFolder.ServerRelativeUrl

    const added: Array<{ extensionId: string; itemId: number; name: string }> = []
    for (const ext of extensions) {
      const zipFile = zip.file(ext.file)
      if (!zipFile) throw new Error(format(strings.CatalogExtensionFileMissing, ext.file))
      const content = await zipFile.async('string')
      // Stamp the source package id/version into the file so the catalog can
      // later detect that an installed extension is outdated (version-in-file).
      const stamped = PackageInstaller._stampExtension(content, manifest, ext.id)
      const fileName = ext.file.split('/').pop() as string
      const fileInfo = await web
        .getFolderByServerRelativePath(folderUrl)
        .files.addUsingPath(fileName, stamped, { Overwrite: true })
      const item = await web
        .getFileByServerRelativePath(fileInfo.ServerRelativeUrl)
        .getItem<{ Id: number }>('Id')
      await item.update({
        Title: ext.name,
        GtDescription: ext.description ?? manifest.description ?? '',
        GtExtensionDefault: !!ext.defaultSelected,
        // Only sent when the manifest states it, so a lock set by an
        // administrator on the Prosjekttillegg item survives a re-import.
        ...(ext.locked === undefined ? {} : { GtExtensionLocked: !!ext.locked }),
        ...(ext.shieldsProjectData === undefined
          ? {}
          : { GtShieldsProjectData: !!ext.shieldsProjectData })
      })
      added.push({ extensionId: ext.id, itemId: item.Id, name: ext.name })
    }
    return added
  }

  /**
   * Throws when the hub's Prosjekttillegg library lacks the column that makes an
   * extension shield project data, as on a hub upgraded without its templates.
   * Checked before the file is written: the update would refuse the flag, and leave
   * an extension that shields nothing.
   */
  private static async _requireShieldingColumn(): Promise<void> {
    const columns = await SPDataAdapter.portalDataService.web.lists
      .getByTitle(resource.Lists_ProjectExtensions_Title)
      .fields.filter("InternalName eq 'GtShieldsProjectData'")
      .select('InternalName')()
    if (columns.length === 0) {
      throw new Error(
        format(strings.CatalogShieldingColumnMissing, resource.Lists_ProjectExtensions_Title)
      )
    }
  }

  /**
   * Create/refresh the package's List Content (Listeinnhold) configs on the hub
   * and return their item ids. Each config is upserted by `Title` (re-import
   * updates the existing item instead of duplicating it). These items tell the
   * setup wizard to copy rows from a hub `GtLccSourceList` into a project's
   * `GtLccDestinationList` — or, when the manifest entry carries a
   * `plannerTitle`, to turn the source rows into **Planner tasks** (the item
   * gets the Planner content-type variant + `GtPlannerName`, like the standard
   * seeded «Planneroppgaver» config). The source list must already exist on the
   * hub (it is provisioned by the hub template before this runs). The returned
   * ids are linked to the Maloppsett item via `ListContentConfigLookup`.
   */
  private static async _addListContentConfigs(
    manifest: IPackageManifest
  ): Promise<Array<{ title: string; itemId: number }>> {
    const configs = manifest.provisioning?.listContent ?? []
    if (configs.length === 0) return []
    const web = SPDataAdapter.portalDataService.web
    const list = web.lists.getByTitle(resource.Lists_ListContent_Title)

    const result: Array<{ title: string; itemId: number }> = []
    for (const cfg of configs) {
      const properties: Record<string, any> = {
        Title: cfg.title,
        GtDescription: cfg.description ?? manifest.description ?? '',
        GtLccSourceList: cfg.sourceList,
        GtLccDestinationList: cfg.destinationList ?? cfg.sourceList,
        GtLccFields: cfg.fields ?? '-',
        GtLccDefault: !!cfg.default,
        GtLccHidden: !!cfg.hidden,
        GtLccLocked: !!cfg.locked
      }
      if (cfg.plannerTitle) {
        // Planner variant of the Listeinnhold content type (see
        // Templates/Portfolio/Objects/Lists/Listeinnhold.xml) — makes the
        // wizard route this config through PlannerConfiguration.
        properties.ContentTypeId = '0x0100B8B4EE61A547B247B49CFC21B67D5B7D01'
        properties.GtPlannerName = cfg.plannerTitle
      }
      const existing = await list.items
        .filter(`Title eq '${PackageInstaller._escapeOData(cfg.title)}'`)
        .select('Id')
        .top(1)<Array<{ Id: number }>>()
      let itemId: number
      if (existing[0]) {
        itemId = existing[0].Id
        await list.items.getById(itemId).update(properties)
      } else {
        const addResult = await list.items.add(properties)
        itemId = addResult.Id
      }
      result.push({ title: cfg.title, itemId })
    }
    return result
  }

  /**
   * Doubles single quotes in package titles embedded in OData string literals.
   */
  private static _escapeOData(value: string): string {
    return value.replace(/'/g, "''")
  }

  /**
   * Embed a `PpPackage` stamp ({ id, version, extensionId }) at the root of the
   * extension JSON. The sp-js-provisioning handlers ignore unknown keys, so it
   * is inert at provisioning time but lets the catalog read the installed
   * version back from the Prosjekttillegg library. Falls back to the raw content
   * if the file isn't valid JSON.
   */
  private static _stampExtension(
    content: string,
    manifest: IPackageManifest,
    extensionId: string
  ): string {
    try {
      const json = JSON.parse(content)
      json.PpPackage = { id: manifest.id, version: manifest.version, extensionId }
      return JSON.stringify(json, null, 2)
    } catch {
      return content
    }
  }

  private static async _ensureFolder(web: any, parentUrl: string, name: string): Promise<void> {
    try {
      await web.getFolderByServerRelativePath(parentUrl).folders.addUsingPath(name)
    } catch {
      // Best-effort creation: an unusable folder is reported by the subsequent upload.
    }
  }
}
