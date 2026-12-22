import { ProvisioningSchema } from './ProvisioningSchema'
import type { CloudTemplatePackage } from '../services/CloudTemplate/CloudTemplatePackage'
import { IManifestExtension } from './IPackageManifest'
import { ProjectExtension, IProjectExtensionSPItem } from './ProjectExtension'

/**
 * A project extension (prosjekttillegg) that belongs to a cloud template.
 * Unlike {@link ProjectExtension}, its schema is read from the
 * downloaded `.pppkg` instead of the hub Prosjekttillegg library — so it can be
 * applied to a project without the extension existing on the hub.
 */
export class CloudProjectExtension extends ProjectExtension {
  private _file: string
  private _package: CloudTemplatePackage

  /**
   * Build a `CloudProjectExtension` from a manifest extension entry.
   *
   * @param pkg Resolved cloud template package (source of the bundled schema)
   * @param id Synthetic, unique id within the cloud extension set
   */
  public static fromManifest(
    ext: IManifestExtension,
    pkg: CloudTemplatePackage,
    id: number
  ): CloudProjectExtension {
    const spItem: IProjectExtensionSPItem = {
      Id: id,
      File: { UniqueId: '', Name: ext.file, Title: ext.name, ServerRelativeUrl: '' },
      FieldValuesAsText: { GtDescription: ext.description ?? '' },
      GtExtensionDefault: !!ext.defaultSelected,
      GtExtensionHidden: false,
      GtExtensionLocked: !!ext.locked,
      GtShieldsProjectData: !!ext.shieldsProjectData
    }
    const instance = new CloudProjectExtension(spItem, undefined)
    instance._file = ext.file
    instance._package = pkg
    return instance
  }

  /**
   * A bundled extension always belongs to its cloud template. The base
   * implementation compares hub item ids, which the synthetic cloud ids never
   * match, so it is overridden here (this also makes `locked` bundled extensions
   * mandatory through `isMandatoryForTemplate`).
   */
  public isDefaultForTemplate(): boolean {
    return true
  }

  /**
   * Returns the bundled extension schema from the `.pppkg` (no hub read).
   */
  public async getSchema(): Promise<ProvisioningSchema> {
    return this._package.getExtensionSchema(this._file)
  }
}
