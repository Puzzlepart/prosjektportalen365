/**
 * Package type as defined by the hosting manifest/catalog schema.
 */
export type PackageType = 'template' | 'extension' | 'content'

/**
 * Project extension (prosjekttillegg) entry in a package manifest.
 */
export interface IManifestExtension {
  id: string
  name: string
  description?: string
  /**
   * Relative path to the extension JSON file inside the `.pppkg`
   * (e.g. `provisioning/extensions/EnkeltProsjekt.json`).
   */
  file: string
  /**
   * Informational only (not read by Prosjektportalen). Use `locked` to make the
   * extension mandatory for its template.
   */
  optional?: boolean
  /**
   * Pre-select the extension in the setup wizard (`GtExtensionDefault`). Note
   * that the hub item flag is hub-wide: the extension is then pre-selected for
   * every template, not only the one it is linked to.
   */
  defaultSelected?: boolean
  /**
   * Lock the extension (`GtExtensionLocked`). For the template it is linked to
   * (import: Maloppsett `GtProjectExtensions`; cloud: bundled in the `.pppkg`)
   * it is always applied and cannot be deselected. Combined with
   * `defaultSelected: false` it is also hidden in the wizard, which mirrors a
   * hidden, template-bound Prosjekttillegg item.
   */
  locked?: boolean
  /**
   * The extension shields project data (`GtShieldsProjectData`): a project set up with it keeps its
   * status reports and properties on its own site instead of on the hub. A package with such an
   * extension needs `minPPVersion` 1.16.0: an earlier import adds the extension without the
   * shielding.
   */
  shieldsProjectData?: boolean
}

/**
 * Standard content item entry in a package manifest.
 */
export interface IManifestContentItem {
  id: string
  name: string
  description?: string
  /**
   * Relative path to the content JSON file inside the `.pppkg`
   * (e.g. `content/phase-checklist.json`).
   */
  sourceFile: string
  /**
   * Target SharePoint list (internal/display name).
   */
  targetList: string
  optional?: boolean
  defaultSelected?: boolean
}

/**
 * List-content configuration (Listeinnhold) entry in a package manifest. Each
 * entry becomes an item in the hub **Listeinnhold** (List Content) list and is
 * linked to the imported Maloppsett item via `ListContentConfigLookup`, so the
 * setup wizard can copy rows from a hub `sourceList` into a project's
 * `destinationList` when the template is used.
 *
 * For a **cloud template** nothing is provisioned to the hub — the
 * setup wizard reads the rows directly from the bundled `hub-template.json`
 * `Lists[]` entry whose `Title === sourceList` and applies them to the project's
 * `destinationList`.
 */
export interface IManifestListContent {
  /**
   * Title of the Listeinnhold item — also the upsert key (re-import updates the
   * item with the same title instead of duplicating it).
   */
  title: string
  description?: string
  /**
   * Hub list the rows are copied **from** (`GtLccSourceList`). Typically a list
   * provisioned by this package's hub template.
   */
  sourceList: string
  /**
   * Project list the rows are copied **into** (`GtLccDestinationList`). Defaults
   * to {@link sourceList} when omitted.
   */
  destinationList?: string
  /**
   * Comma-separated internal names of the columns to copy (`GtLccFields`), or
   * `-` for none. Example: `GtSortOrder,Title,GtProjectPhase`.
   */
  fields?: string
  /** Selected by default in the setup wizard (`GtLccDefault`). */
  default?: boolean
  /** Hidden from the setup wizard (`GtLccHidden`). */
  hidden?: boolean
  /** Locked (cannot be deselected) in the setup wizard (`GtLccLocked`). */
  locked?: boolean
  /**
   * Marks the entry as **Planner task content** (`GtPlannerName`): the rows in
   * {@link sourceList} become tasks in a Planner plan with this title, created
   * at project setup (buckets from `GtCategory`, checklists from `GtChecklist`,
   * order from `GtSortOrder`). {@link destinationList} is ignored — nothing is
   * copied into a project list. Maps to the Planner variant of the Listeinnhold
   * content type.
   */
  plannerTitle?: string
}

/**
 * `manifest.json` inside a `.pppkg`. Mirrors
 * `schema/pppkg-manifest.schema.json` in the hosting repo.
 *
 * Lives in shared-library so both PortfolioExtensions (catalog import) and
 * ProjectExtensions (cloud template resolution in the setup wizard) share one definition.
 */
export interface IPackageManifest {
  $schema?: string
  id: string
  name: string
  description?: string
  version: string
  author: string
  license?: string
  minPPVersion?: string
  thumbnail?: string
  /**
   * Relative paths (within the package) to screenshot images bundled in the
   * `.pppkg` and hosted in the catalog repo, e.g.
   * `['assets/screenshots/forside.png', 'assets/screenshots/meny.png']`. The
   * build resolves these to absolute raw URLs in `catalog.json`. Shown as a
   * navigable carousel (with a full-size lightbox) in the catalog details pane.
   */
  screenshots?: string[]
  /**
   * Fluent UI icon name used as the Maloppsett item's icon (`IconName`) when a
   * template is imported. Falls back to a default when omitted.
   */
  icon?: string
  tags?: string[]
  type: PackageType
  /**
   * Whether this package can run as a cloud template. Publishing as a cloud
   * template provisions the hub dependencies (site fields, content types and
   * their hub-list bindings, hub configuration rows and — feature-flag gated —
   * taxonomy term sets); the project-level content is applied straight from
   * the `.pppkg` at setup time.
   *
   * Set to `false` for packages that require hub-side content beyond that
   * (e.g. files or property-bag entries on the hub, or standalone hub
   * libraries). Absent = treated as `true`. When `false`, the catalog disables
   * the publish action and the setup wizard warns on selection ("at own
   * risk").
   */
  cloudCompatible?: boolean
  /**
   * Optional reason (Norwegian) shown when {@link cloudCompatible}
   * is `false` — explains what hub-side content blocks cloud use.
   */
  cloudCompatibleReason?: string
  /**
   * The package requires **Bestillingsportalen** to be installed for full use
   * (shown as a dependency tag in the catalog). Absent = not required.
   */
  requiresBestillingsportalen?: boolean
  /**
   * The package requires **Microsoft Entra** resources (app registrations,
   * permissions, etc.) to be set up for full use (shown as a dependency tag in
   * the catalog). Absent = not required.
   */
  requiresEntra?: boolean
  /**
   * Locales the package is available in, as BCP-47 codes (e.g. `nb-NO`,
   * `en-US`). Shown as an availability tag in the catalog. Absent = treated as
   * Norwegian only.
   */
  languages?: string[]
  provisioning?: {
    /**
     * Relative path to the hub-level sp-js-provisioning schema
     * (e.g. `provisioning/hub-template.json`).
     */
    hubTemplate?: string
    /**
     * Relative path to the project-level sp-js-provisioning schema
     * (e.g. `provisioning/template.json`).
     */
    template?: string
    /**
     * Content type ID (defined by the hub template) to record as
     * `GtProjectContentType` on the imported Maloppsett item, so the setup
     * wizard provisions projects from this template with that content type.
     */
    projectContentTypeId?: string
    /**
     * Content type ID (defined by the hub template) to record as
     * `GtProjectStatusContentType` on the imported Maloppsett item, so status
     * reports for projects created from this template use that content type
     * instead of the standard one.
     */
    projectStatusContentTypeId?: string
    /**
     * Term set ID (provisioned by the hub template) to record as
     * `GtProjectPhaseTermId` on the imported Maloppsett item, so projects created
     * from this template use this template's phase term set instead of the
     * standard one.
     */
    projectPhaseTermSetId?: string
    extensions?: IManifestExtension[]
    /**
     * List-content (Listeinnhold) configurations created on the hub and linked
     * to the imported Maloppsett item.
     */
    listContent?: IManifestListContent[]
    /**
     * Per-locale provisioning overrides, keyed by BCP-47 code (e.g. `en-US`).
     * When the hub's language matches a key, the import applies that locale's
     * `hubTemplate`/`template`/`extensions`/`listContent` and uses its
     * `name`/`description` on the Maloppsett item; otherwise the base (top-level)
     * provisioning is used. See {@link IPackageManifest.languages}.
     */
    localized?: Record<
      string,
      {
        name?: string
        description?: string
        hubTemplate?: string
        template?: string
        extensions?: IManifestExtension[]
        listContent?: IManifestListContent[]
      }
    >
  }
  content?: {
    items: IManifestContentItem[]
  }
  changelog?: string
}
