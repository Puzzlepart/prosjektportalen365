import { CloudProjectExtension } from './CloudProjectExtension'
import { IManifestExtension } from './IPackageManifest'

const EXTENSION: IManifestExtension = {
  id: 'ext-a',
  name: 'Skjerming',
  description: 'Lagrer prosjektdata på prosjektområdet',
  file: 'provisioning/extensions/Skjerming.json'
}

/** The package the extension's file is read from. */
const PACKAGE = { getExtensionSchema: jest.fn(() => Promise.resolve({ Parameters: {} })) } as any

describe('CloudProjectExtension.fromManifest', () => {
  it("has the manifest's name, description and flags, the shielding of project data too", () => {
    const extension = CloudProjectExtension.fromManifest(
      { ...EXTENSION, defaultSelected: true, locked: true, shieldsProjectData: true },
      PACKAGE,
      3
    )
    expect(extension).toMatchObject({
      id: 3,
      text: 'Skjerming',
      subText: 'Lagrer prosjektdata på prosjektområdet',
      isDefault: true,
      isLocked: true,
      shieldsProjectData: true
    })
  })

  it('shields nothing, and is neither default nor locked, when the manifest does not say so', () => {
    expect(CloudProjectExtension.fromManifest(EXTENSION, PACKAGE, 1)).toMatchObject({
      isDefault: false,
      isLocked: false,
      shieldsProjectData: false
    })
  })

  it('belongs to its template, and reads its schema from the package', async () => {
    const extension = CloudProjectExtension.fromManifest(EXTENSION, PACKAGE, 1)
    expect(extension.isDefaultForTemplate()).toBe(true)
    expect(await extension.getSchema()).toEqual({ Parameters: {} })
    expect(PACKAGE.getExtensionSchema).toHaveBeenCalledWith(EXTENSION.file)
  })
})
