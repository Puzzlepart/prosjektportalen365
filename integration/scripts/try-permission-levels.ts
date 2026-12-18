import { spfi } from '@pnp/sp'
import '@pnp/sp/presets/all.js'
import { signedIn } from '../src/auth.ts'
import { authMode } from '../src/env.ts'

/**
 * V1 in `docs/plans/ideamodule-revamp.md`: which permission levels let a user edit every row of a
 * list set to «edit own only», change the list, or delete. Runs as the e2e user, with the session
 * from `e2e/.auth/user.json` (`INTEGRATION_COOKIES_FILE` names another), never app-only: the CI app
 * is not permission-trimmed, so it would be allowed everything. On the test tenant the e2e user
 * is the admin, an admin of every site, which makes the trial worthless: there it runs in the
 * browser, as a test user without admin rights (`permission-levels-browser.js`).
 *
 *   npm run try-permission-levels -- whoami <site url>
 *   npm run try-permission-levels -- check <site url>
 *
 * `whoami` prints the e2e user's login name, which the site's owner gives the levels to, and
 * whether the user is a site admin there, which would make the trial worthless. `check` needs the
 * five trial lists the owner has made on the site (`TRIAL_LISTS`), each set to read all and edit
 * own only, with inheritance broken, a row of the owner's titled «Eierens rad», and the e2e user
 * given the level the list is named after, and no other. On each list it reads and edits the
 * owner's row, adds a row of its own and edits it, changes the list's description, and deletes its
 * row to the recycle bin; then it prints what SharePoint allowed beside what V1 expects. It
 * changes those lists only, and the owner's row only where editing it is allowed (to the same
 * title).
 */

/** What V1 expects a level to allow, step by step. */
interface IExpected {
  readOwnersRow: boolean
  editOwnersRow: boolean
  addOwnRow: boolean
  editOwnRow: boolean
  changeList: boolean
  deleteOwnRow: boolean
}

type Step = keyof IExpected

/** The steps, in the order they are tried, with their names in the printed table. */
const STEPS: Array<[Step, string]> = [
  ['readOwnersRow', 'les eierens rad'],
  ['editOwnersRow', 'rediger eierens rad'],
  ['addOwnRow', 'legg til egen rad'],
  ['editOwnRow', 'rediger egen rad'],
  ['changeList', 'endre listen'],
  ['deleteOwnRow', 'slett egen rad']
]

/**
 * The trial lists, each named after the level the e2e user has on it, with what V1 expects of
 * the level. «Rediger» editing only its own rows is the claim from memory that V1 checks (D18);
 * the two levels of our own are D18's (contribute and «override list behaviours») and P17's
 * (contribute without delete).
 */
const TRIAL_LISTS: Array<[string, IExpected]> = [
  [
    'V1 Bidra',
    {
      readOwnersRow: true,
      editOwnersRow: false,
      addOwnRow: true,
      editOwnRow: true,
      changeList: false,
      deleteOwnRow: true
    }
  ],
  [
    'V1 Rediger',
    {
      readOwnersRow: true,
      editOwnersRow: false,
      addOwnRow: true,
      editOwnRow: true,
      changeList: true,
      deleteOwnRow: true
    }
  ],
  [
    'V1 Utforme',
    {
      readOwnersRow: true,
      editOwnersRow: true,
      addOwnRow: true,
      editOwnRow: true,
      changeList: true,
      deleteOwnRow: true
    }
  ],
  [
    'V1 Idébehandler',
    {
      readOwnersRow: true,
      editOwnersRow: true,
      addOwnRow: true,
      editOwnRow: true,
      changeList: false,
      deleteOwnRow: true
    }
  ],
  [
    'V1 Idéinnmelder',
    {
      readOwnersRow: true,
      editOwnersRow: false,
      addOwnRow: true,
      editOwnRow: true,
      changeList: false,
      deleteOwnRow: false
    }
  ]
]

/** The title of the owner's row on each list. */
const OWNERS_ROW = 'Eierens rad'

type Outcome = 'tillatt' | 'nektet' | `feil ${string}`

/**
 * What SharePoint answered: allowed, refused (401 or 403), or another error, by its status, or by
 * its message when it has none.
 */
async function attempt(action: () => Promise<unknown>): Promise<Outcome> {
  try {
    await action()
    return 'tillatt'
  } catch (error) {
    const status = (error as { status?: number }).status
    if (status === 401 || status === 403) return 'nektet'
    return `feil ${status ?? (error as Error).message}`
  }
}

const [mode, siteArgument] = process.argv.slice(2)
if (!['whoami', 'check'].includes(mode) || !siteArgument) {
  console.error('Usage: node scripts/try-permission-levels.ts whoami|check <site url>')
  process.exit(2)
}
if (authMode() !== 'cookies') {
  console.error(
    'V1 runs as the e2e user only: sign in with `npx playwright test --project=setup` in e2e/, and do not force INTEGRATION_AUTH=certificate'
  )
  process.exit(2)
}
const siteUrl = siteArgument.replace(/\/+$/, '')
const sp = spfi(siteUrl).using(signedIn('cookies', siteUrl))

if (mode === 'whoami') {
  const user = await sp.web.currentUser.select('LoginName', 'IsSiteAdmin')()
  console.log(JSON.stringify({ loginName: user.LoginName, isSiteAdmin: user.IsSiteAdmin }))
  process.exit(0)
}

const rows: string[][] = []
let differs = 0
for (const [title, expected] of TRIAL_LISTS) {
  const list = sp.web.lists.getByTitle(title)
  const outcome = {} as Record<Step, Outcome>
  const found: Array<{ Id: number; Title: string }> = []
  outcome.readOwnersRow = await attempt(async () => {
    found.push(...(await list.items.select('Id', 'Title').filter(`Title eq '${OWNERS_ROW}'`)()))
    if (!found.length) throw new Error(`no row titled «${OWNERS_ROW}»`)
  })
  const ownersRow = found[0]
  // To the same title: a write all the same, which «edit own only» refuses on another's row.
  outcome.editOwnersRow = ownersRow
    ? await attempt(() => list.items.getById(ownersRow.Id).update({ Title: ownersRow.Title }))
    : 'feil no row to edit'
  const added: Array<{ Id: number }> = []
  outcome.addOwnRow = await attempt(async () => {
    added.push(await list.items.add({ Title: 'Testbrukerens rad' }))
  })
  const ownRow = added[0]
  outcome.editOwnRow = ownRow
    ? await attempt(() =>
        list.items.getById(ownRow.Id).update({ Title: 'Testbrukerens rad (endret)' })
      )
    : 'feil no row to edit'
  outcome.changeList = await attempt(() =>
    list.update({ Description: 'Endret av testbrukeren (V1)' })
  )
  outcome.deleteOwnRow = ownRow
    ? await attempt(() => list.items.getById(ownRow.Id).recycle())
    : 'feil no row to delete'

  for (const [step, name] of STEPS) {
    const wanted = expected[step] ? 'tillatt' : 'nektet'
    const same = outcome[step] === wanted
    if (!same) differs++
    rows.push([title, name, wanted, outcome[step], same ? '' : '<- avviker'])
  }
}

const table = [['Liste', 'Handling', 'Forventet', 'SharePoint', ''], ...rows]
const widths = table[0].map((_, column) => Math.max(...table.map((row) => row[column].length)))
for (const row of table) {
  console.log(row.map((cell, column) => cell.padEnd(widths[column])).join('  '))
}
console.log(differs ? `${differs} avvik fra det V1 forventer` : 'Som V1 forventer')
