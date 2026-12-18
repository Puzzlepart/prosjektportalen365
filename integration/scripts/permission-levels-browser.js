/**
 * V1 in the browser (V1 in `docs/plans/ideamodule-revamp.md`): which permission levels let a user
 * edit every row of a list set to «edit own only», change the list, or delete. Paste this file into
 * the console of a page on the trial site's host, then:
 *
 *   signed in as the site's owner
 *     await V1.setup(V1.everyone())  // or a test user's login name, i:0#.f|membership|…
 *     await V1.verify()              // the lists' settings, and who has which level on each
 *   signed in as the test user
 *     await V1.whoami()          // who is signed in, and whether an admin of the site
 *     await V1.check()           // the trial, with what V1 expects beside what SharePoint allowed
 *   signed in as the owner again
 *     await V1.cleanup()
 *
 * `setup` makes the two levels of our own on the site (contribute with «override list behaviours»,
 * D18; contribute without delete, P17) and five lists, each set to read all and edit own only,
 * with inheritance broken and nothing copied, a row of the owner's titled «Eierens rad», and the
 * test user given the level the list is named after and no other. Given to «everyone except
 * external users» (`V1.everyone()`), the level is any test user's who is not an admin of the site,
 * whichever one signs in. `check` tries, on each list, reading and editing the owner's row (to the
 * same title), adding a row of its own and editing it, changing the list's description, and
 * deleting its row to the recycle bin. `cleanup` moves the five lists to the recycle bin and
 * deletes the two levels; the test user stays in the site's users, without permissions. The same
 * check runs in Node with the e2e user's session (`npm run try-permission-levels`, whose
 * expectations these are), where the e2e user is not an admin. Run on 2026-12-08 as the test user
 * christine on `PR1808TestA`, the user switched in the browser: every step as V1 expects.
 */
window.V1 = (() => {
  const site =
    window.V1_SITE ??
    window._spPageContextInfo?.webAbsoluteUrl ??
    location.origin + location.pathname.split('/').slice(0, 3).join('/')
  const PROCESSOR = 'V1 Idébehandler (prøve)'
  const REPORTER = 'V1 Idéinnmelder (prøve)'
  const OWNERS_ROW = 'Eierens rad'
  // The steps, with their names in the result, in the order they are tried.
  const STEPS = [
    ['readOwnersRow', 'les eierens rad'],
    ['editOwnersRow', 'rediger eierens rad'],
    ['addOwnRow', 'legg til egen rad'],
    ['editOwnRow', 'rediger egen rad'],
    ['changeList', 'endre listen'],
    ['deleteOwnRow', 'slett egen rad']
  ]
  // Each list, the level it gives the test user (a built-in one by its type, one of ours by its
  // name), and what V1 expects the level to allow, step by step in STEPS' order.
  const LISTS = [
    ['V1 Bidra', { type: 3 }, [true, false, true, true, false, true]],
    ['V1 Rediger', { type: 6 }, [true, false, true, true, true, true]],
    ['V1 Utforme', { type: 4 }, [true, true, true, true, true, true]],
    ['V1 Idébehandler', { name: PROCESSOR }, [true, true, true, true, false, true]],
    ['V1 Idéinnmelder', { name: REPORTER }, [true, false, true, true, false, false]]
  ]
  // Bits of a mask's low half, at PermissionKind - 1.
  const OVERRIDE_LIST_BEHAVIORS = 1 << 8 // CancelCheckout, 9
  const DELETE_LIST_ITEMS = 1 << 3 // 4
  const DELETE_VERSIONS = 1 << 7 // 8

  /** The site's request digest, for the writes. */
  async function digest() {
    const response = await fetch(`${site}/_api/contextinfo`, {
      method: 'POST',
      headers: { Accept: 'application/json;odata=nometadata' }
    })
    return (await response.json()).FormDigestValue
  }

  /** A REST call to the site, verbose, failing with SharePoint's status and answer. */
  async function call(method, path, body, headers = {}) {
    const response = await fetch(site + path, {
      method,
      cache: 'no-store',
      headers: {
        Accept: 'application/json;odata=verbose',
        'Content-Type': 'application/json;odata=verbose',
        ...(method === 'GET' ? {} : { 'X-RequestDigest': await digest() }),
        ...headers
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    })
    const text = await response.text()
    if (!response.ok) {
      throw Object.assign(
        new Error(`${method} ${path}: ${response.status} ${text.slice(0, 300)}`),
        {
          status: response.status
        }
      )
    }
    return text ? JSON.parse(text).d : undefined
  }

  /** A MERGE of an entity's properties. */
  const merge = (path, body) =>
    call('POST', path, body, { 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' })

  const list = (title) => `/_api/web/lists/getByTitle('${encodeURIComponent(title)}')`

  /** A level's id: a built-in one by its type, one of ours by its name. */
  async function levelId(level) {
    const path = level.type
      ? `/_api/web/roledefinitions/getbytype(${level.type})`
      : `/_api/web/roledefinitions/getbyname('${encodeURIComponent(level.name)}')`
    return (await call('GET', path)).Id
  }

  /**
   * The login name of «everyone except external users» in the page's tenant, whose levels every
   * signed-in user of the tenant has.
   */
  function everyone() {
    const tenant = window._spPageContextInfo?.aadTenantId
    if (!tenant)
      throw new Error('No tenant id on the page: open a classic page, such as Site contents')
    return `c:0-.f|rolemanager|spo-grid-all-users/${tenant}`
  }

  /**
   * As the owner: makes the two levels and the five lists, and gives the user or claim its level
   * on each.
   */
  async function setup(loginName) {
    if (
      !/^(i:0#\.f\|membership\||c:0-\.f\|rolemanager\|spo-grid-all-users\/)/.test(loginName ?? '')
    ) {
      throw new Error("Give a user's login name, i:0#.f|membership|…, or V1.everyone()")
    }
    const contribute = (await call('GET', '/_api/web/roledefinitions/getbytype(3)')).BasePermissions
    const low = Number(contribute.Low) >>> 0
    const makeLevel = (name, mask, description) =>
      call('POST', '/_api/web/roledefinitions', {
        __metadata: { type: 'SP.RoleDefinition' },
        Name: name,
        Description: description,
        Order: 200,
        BasePermissions: {
          __metadata: { type: 'SP.BasePermissions' },
          High: String(contribute.High),
          Low: String(mask >>> 0)
        }
      })
    await makeLevel(
      PROCESSOR,
      low | OVERRIDE_LIST_BEHAVIORS,
      'V1: bidra og overstyr listeatferd. Slettes etter prøven.'
    )
    await makeLevel(
      REPORTER,
      low & ~DELETE_LIST_ITEMS & ~DELETE_VERSIONS,
      'V1: bidra uten sletting. Slettes etter prøven.'
    )
    const user = await call('POST', '/_api/web/ensureuser', { logonName: loginName })
    for (const [title, level] of LISTS) {
      await call('POST', '/_api/web/lists', {
        __metadata: { type: 'SP.List' },
        BaseTemplate: 100,
        Title: title,
        Description: 'V1-prøve, slettes etter prøven'
      })
      await merge(list(title), {
        __metadata: { type: 'SP.List' },
        ReadSecurity: 1,
        WriteSecurity: 2
      })
      await call(
        'POST',
        `${list(title)}/breakroleinheritance(copyRoleAssignments=false,clearSubscopes=true)`
      )
      await call(
        'POST',
        `${list(title)}/roleassignments/addroleassignment(principalid=${user.Id},roledefid=${await levelId(level)})`
      )
      const { ListItemEntityTypeFullName: type } = await call(
        'GET',
        `${list(title)}?$select=ListItemEntityTypeFullName`
      )
      await call('POST', `${list(title)}/items`, { __metadata: { type }, Title: OWNERS_ROW })
    }
    return verify()
  }

  /** As the owner: each list's settings, its rows, and who has which level on it. */
  async function verify() {
    const result = []
    for (const [title] of LISTS) {
      const settings = await call(
        'GET',
        `${list(title)}?$select=ReadSecurity,WriteSecurity,HasUniqueRoleAssignments,ItemCount`
      )
      const assignments = await call(
        'GET',
        `${list(title)}/roleassignments?$expand=Member,RoleDefinitionBindings`
      )
      result.push({
        title,
        readAll: settings.ReadSecurity === 1,
        editOwnOnly: settings.WriteSecurity === 2,
        unique: settings.HasUniqueRoleAssignments,
        rows: settings.ItemCount,
        levels: assignments.results.map(
          (assignment) =>
            `${assignment.Member.Title}: ${assignment.RoleDefinitionBindings.results.map((level) => level.Name).join(', ')}`
        )
      })
    }
    return result
  }

  /** Who is signed in, and whether an admin of the site, which would make the trial worthless. */
  async function whoami() {
    const user = await call('GET', '/_api/web/currentuser?$select=LoginName,IsSiteAdmin')
    return { loginName: user.LoginName, isSiteAdmin: user.IsSiteAdmin }
  }

  /** What SharePoint answered a step: allowed, refused (401 or 403), or another status. */
  async function attempt(action) {
    try {
      await action()
      return 'tillatt'
    } catch (error) {
      if (error.status === 401 || error.status === 403) return 'nektet'
      return `feil ${error.status ?? error.message}`
    }
  }

  /** As the test user: the trial on each list, and what differs from what V1 expects. */
  async function check() {
    if ((await whoami()).isSiteAdmin)
      throw new Error('Signed in as a site admin: sign in as the test user')
    const rows = []
    for (const [title, , expected] of LISTS) {
      const outcome = {}
      const filter = encodeURIComponent(`Title eq '${OWNERS_ROW}'`)
      let owners
      outcome.readOwnersRow = await attempt(async () => {
        owners = (await call('GET', `${list(title)}/items?$select=Id,Title&$filter=${filter}`))
          .results[0]
        if (!owners) throw new Error(`no row titled «${OWNERS_ROW}»`)
      })
      // To the same title: a write all the same, which «edit own only» refuses on another's row.
      outcome.editOwnersRow = owners
        ? await attempt(() =>
            merge(`${list(title)}/items(${owners.Id})`, {
              __metadata: { type: owners.__metadata.type },
              Title: owners.Title
            })
          )
        : 'feil ingen rad'
      let own
      outcome.addOwnRow = await attempt(async () => {
        const { ListItemEntityTypeFullName: type } = await call(
          'GET',
          `${list(title)}?$select=ListItemEntityTypeFullName`
        )
        own = await call('POST', `${list(title)}/items`, {
          __metadata: { type },
          Title: 'Testbrukerens rad'
        })
      })
      outcome.editOwnRow = own
        ? await attempt(() =>
            merge(`${list(title)}/items(${own.Id})`, {
              __metadata: { type: own.__metadata.type },
              Title: 'Testbrukerens rad (endret)'
            })
          )
        : 'feil ingen rad'
      outcome.changeList = await attempt(() =>
        merge(list(title), {
          __metadata: { type: 'SP.List' },
          Description: 'Endret av testbrukeren (V1)'
        })
      )
      outcome.deleteOwnRow = own
        ? await attempt(() => call('POST', `${list(title)}/items(${own.Id})/recycle()`))
        : 'feil ingen rad'
      STEPS.forEach(([step, name], index) => {
        const wanted = expected[index] ? 'tillatt' : 'nektet'
        rows.push({
          liste: title,
          handling: name,
          forventet: wanted,
          sharepoint: outcome[step],
          avvik: outcome[step] !== wanted
        })
      })
    }
    const differs = rows.filter((row) => row.avvik).length
    return { rows, summary: differs ? `${differs} avvik fra det V1 forventer` : 'Som V1 forventer' }
  }

  /** As the owner: moves the five lists to the recycle bin and deletes the two levels. */
  async function cleanup() {
    const left = []
    for (const [title] of LISTS) {
      try {
        await call('POST', `${list(title)}/recycle()`)
      } catch (error) {
        left.push(String(error))
      }
    }
    for (const name of [PROCESSOR, REPORTER]) {
      try {
        const id = await levelId({ name })
        await call('POST', `/_api/web/roledefinitions(${id})`, undefined, {
          'X-HTTP-Method': 'DELETE',
          'IF-MATCH': '*'
        })
      } catch (error) {
        left.push(String(error))
      }
    }
    return left.length ? left : 'Fjernet'
  }

  return { everyone, setup, verify, whoami, check, cleanup, site }
})()
