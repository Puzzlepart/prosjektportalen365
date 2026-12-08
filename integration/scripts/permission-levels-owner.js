/**
 * V1's lists and levels on the trial site, made and removed as the site's owner (V1 in
 * `docs/plans/ideamodule-revamp.md`; the e2e user's side is `try-permission-levels.ts`). Run in
 * the browser, in a page of the trial site, signed in as its owner: paste this file into the
 * console, then
 *
 *   await V1.setup(loginName)   // the e2e user's, from `npm run try-permission-levels -- whoami <hub>`
 *   await V1.verify(loginName)  // the lists' settings and the user's permissions on each
 *   await V1.cleanup()
 *
 * `setup` makes the two levels of our own on the site (contribute with «override list behaviours»,
 * D18; contribute without delete, P17) and five lists, each set to read all and edit own only,
 * with inheritance broken and nothing copied, a row of the owner's titled «Eierens rad», and the
 * e2e user given the level the list is named after and no other. `cleanup` moves the five lists to
 * the recycle bin and deletes the two levels; the e2e user stays in the site's users, without
 * permissions.
 */
window.V1 = (() => {
  const site =
    window._spPageContextInfo?.webAbsoluteUrl ??
    location.origin + location.pathname.split('/').slice(0, 3).join('/')
  const PROCESSOR = 'V1 Idébehandler (prøve)'
  const REPORTER = 'V1 Idéinnmelder (prøve)'
  // The level each list gives the e2e user: a built-in one by its type, or one of ours by its name.
  const LISTS = [
    ['V1 Bidra', { type: 3 }],
    ['V1 Rediger', { type: 6 }],
    ['V1 Utforme', { type: 4 }],
    ['V1 Idébehandler', { name: PROCESSOR }],
    ['V1 Idéinnmelder', { name: REPORTER }]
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

  /** A REST call to the site, verbose, failing with SharePoint's answer. */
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
    if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${text.slice(0, 300)}`)
    return text ? JSON.parse(text).d : undefined
  }

  const list = (title) => `/_api/web/lists/getByTitle('${encodeURIComponent(title)}')`

  /** A level's id: a built-in one by its type, one of ours by its name. */
  async function levelId(level) {
    const path = level.type
      ? `/_api/web/roledefinitions/getbytype(${level.type})`
      : `/_api/web/roledefinitions/getbyname('${encodeURIComponent(level.name)}')`
    return (await call('GET', path)).Id
  }

  /** Makes the two levels and the five lists, and gives the e2e user its level on each. */
  async function setup(loginName) {
    if (!/^i:0#\.f\|membership\|/.test(loginName ?? '')) {
      throw new Error("Give the e2e user's login name: i:0#.f|membership|…")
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
      await call(
        'POST',
        list(title),
        { __metadata: { type: 'SP.List' }, ReadSecurity: 1, WriteSecurity: 2 },
        { 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' }
      )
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
      await call('POST', `${list(title)}/items`, { __metadata: { type }, Title: 'Eierens rad' })
    }
    return verify(loginName)
  }

  /** Each list's settings, and what the e2e user's permissions on it hold. */
  async function verify(loginName) {
    const has = (low, kind) => ((Number(low) >>> (kind - 1)) & 1) === 1
    const result = []
    for (const [title] of LISTS) {
      const settings = await call(
        'GET',
        `${list(title)}?$select=ReadSecurity,WriteSecurity,HasUniqueRoleAssignments,ItemCount`
      )
      const { GetUserEffectivePermissions: mask } = await call(
        'GET',
        `${list(title)}/getusereffectivepermissions(@u)?@u='${encodeURIComponent(loginName)}'`
      )
      result.push({
        title,
        readAll: settings.ReadSecurity === 1,
        editOwnOnly: settings.WriteSecurity === 2,
        unique: settings.HasUniqueRoleAssignments,
        rows: settings.ItemCount,
        add: has(mask.Low, 2),
        edit: has(mask.Low, 3),
        delete: has(mask.Low, 4),
        overrideListBehaviors: has(mask.Low, 9),
        manageLists: has(mask.Low, 12)
      })
    }
    return result
  }

  /** Moves the five lists to the recycle bin and deletes the two levels. */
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

  return { setup, verify, cleanup, site }
})()
