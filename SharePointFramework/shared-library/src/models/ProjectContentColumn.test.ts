import * as fs from 'fs'
import * as path from 'path'
import { SPProjectContentColumnItem } from './ProjectContentColumn'

/** The hub template's objects, from `lib-commonjs/models`, where the compiled test runs. */
const OBJECTS = path.resolve(__dirname, '../../../../Templates/Portfolio/Objects')

/**
 * The fields a fresh installation gives a hub list, by internal name: those of the content types
 * its template binds. `Id` is SharePoint's own and is not among them.
 */
function fieldsOfList(listFile: string): string[] {
  const list = fs.readFileSync(path.join(OBJECTS, 'Lists', listFile), 'utf8')
  const folder = path.join(OBJECTS, 'ContentTypes')
  const contentTypes = fs
    .readdirSync(folder)
    .filter((file) => file.endsWith('.xml'))
    .map((file) => fs.readFileSync(path.join(folder, file), 'utf8'))
  return [...list.matchAll(/<pnp:ContentTypeBinding ContentTypeID="([^"]+)"/g)].flatMap(
    ([, id]) => {
      const contentType = contentTypes.find((xml) => xml.includes(`<pnp:ContentType ID="${id}"`))
      if (!contentType) throw new Error(`No content type ${id} in ${folder}`)
      return [...contentType.matchAll(/<pnp:FieldRef [^>]*Name="([^"]+)"/g)].map(([, name]) => name)
    }
  )
}

/**
 * The content column model's keys are the `$select` of the list read, and SharePoint refuses the
 * whole read for a field the list lacks. 1.16 took `GtIdeaCopyToProcess` out of fresh installations
 * with the old idea flow while the model still selected it: on a new hub every aggregated overview
 * failed (400), and upgraded hubs, CI's among them, kept the field and hid it.
 */
describe('SPProjectContentColumnItem', () => {
  it('selects only fields a fresh installation gives the project content columns list', () => {
    const fields = fieldsOfList('Prosjektinnholdskolonner.xml')
    expect(fields).toContain('GtManagedProperty')
    const missing = Object.keys(new SPProjectContentColumnItem()).filter(
      (key) => key !== 'Id' && !fields.includes(key)
    )
    expect(missing).toEqual([])
  })
})
