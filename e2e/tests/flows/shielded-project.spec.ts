import { Page } from '@playwright/test'
import { baseURL } from '../../playwright.config'
import { configuredUrl, expect, test, WEB_PART, webPart, webPartByAlias } from '../fixtures/pp365'
import { restGet, siteId } from '../fixtures/rest'
import {
  deleteOwnDraftReports,
  deleteReportButton,
  describeBlockingDrafts,
  draftReports,
  newReportButton,
  statusListTitle,
  statusWebPart
} from '../fixtures/status-report'

/**
 * The shielded project reserved for the browser suite (`E2E_SHIELDED_PROJECT_URL`), set up with
 * the extension «Skjerming», as its members see it: the status page marks its reports shielded and
 * stores a draft on the project's own site; the project information is marked shielded; the
 * timeline says that a shielded project has no timeline items of its own; and the portfolio
 * overview lists the project from its own properties. The hub's lists get nothing of it. Who does
 * not see the project, and setting a project up shielded, are tried by hand.
 *
 * The status flow writes a draft and deletes it again. A new draft copies the last report's
 * values, so the project needs a published report; without one the flow skips.
 */
const hub = baseURL.replace(/\/+$/, '')
const projectUrl = configuredUrl(process.env.E2E_SHIELDED_PROJECT_URL)

/** The tag beside a shielded project's web part titles. */
const SHIELDED = /^skjermet$|^shielded$/i

/** How long search may take to index the project's properties item before a miss is a failure. */
const INDEXING_GRACE_HOURS = 24

/** The title of one of a site's lists, whatever the installation language named it. */
async function listTitle(page: Page, siteUrl: string, pattern: RegExp) {
  const response = await restGet(page, `${siteUrl}/_api/web/lists?$select=Title&$top=500`)
  const titles = ((await response.json()) as { value: { Title: string }[] }).value.map(
    (list) => list.Title
  )
  const title = titles.find((candidate) => pattern.test(candidate))
  if (!title) throw new Error(`No list matching ${pattern} on ${siteUrl}`)
  return title
}

/** The hub's items of a list that name the project by its site id, any report series included. */
async function hubItemsOfProject(page: Page, listTitle: string, site: string) {
  const response = await restGet(
    page,
    `${hub}/_api/web/lists/getbytitle('${listTitle}')/items?$select=Id&$filter=startswith(GtSiteId,'${site}')&$top=10`
  )
  if (!response.ok())
    throw new Error(`Could not read the hub's ${listTitle}: HTTP ${response.status()}`)
  return ((await response.json()) as { value: { Id: number }[] }).value
}

/** The project's title, and how many hours ago its properties item last changed. */
async function projectProperties(page: Page) {
  const properties = await listTitle(page, projectUrl!, /^(prosjektegenskaper|projectproperties)$/i)
  const [web, items] = await Promise.all([
    restGet(page, `${projectUrl}/_api/web?$select=Title`),
    restGet(
      page,
      `${projectUrl}/_api/web/lists/getbytitle('${properties}')/items?$select=Modified&$top=1`
    )
  ])
  const { Title } = (await web.json()) as { Title: string }
  const [item] = ((await items.json()) as { value: { Modified: string }[] }).value
  return {
    title: Title,
    hoursSinceChange: (Date.now() - new Date(item?.Modified ?? 0).getTime()) / 3_600_000
  }
}

test.describe('shielded project', () => {
  test.skip(
    !projectUrl,
    'E2E_SHIELDED_PROJECT_URL is not set (or is the .env.example placeholder); skipping'
  )

  test('the status page marks the reports shielded, and stores a draft on the project site', async ({
    page,
    openPage,
    resolvePage
  }) => {
    test.setTimeout(240_000)
    const started = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const pagePath = await resolvePage(projectUrl!, [
      'Prosjektstatus.aspx',
      'ProjectStatus.aspx',
      'Status.aspx'
    ])
    await openPage(pagePath)
    // Leftovers of an earlier run would keep "Opprett" disabled (one draft at a time).
    if ((await deleteOwnDraftReports(page, projectUrl!, started, projectUrl!)) > 0) {
      await openPage(pagePath)
    }
    let webPart = await statusWebPart(page)
    await expect(webPart.getByText(SHIELDED).first()).toBeVisible({ timeout: 60_000 })
    const create = newReportButton(webPart)
    await expect(create).toBeVisible({ timeout: 60_000 })
    if (!(await create.isEnabled())) {
      const blocking = await describeBlockingDrafts(page, projectUrl!, projectUrl!)
      test.skip(
        true,
        blocking
          ? `a draft keeps "Opprett" disabled: ${blocking} in the project's status list; publish or delete it`
          : 'the test user may not create reports here (no admin permission on the project)'
      )
    }
    const [list, site] = await Promise.all([statusListTitle(page), siteId(page, projectUrl!)])

    try {
      await create.click()
      const panel = page
        .getByRole('dialog')
        .filter({ hasText: /ny statusrapport|new status report/i })
        .first()
      await expect(panel).toBeVisible({ timeout: 60_000 })
      const save = panel.getByRole('button', { name: /^lagre$|^save$/i })
      if (!(await save.isEnabled({ timeout: 10_000 }).catch(() => false))) {
        await page.keyboard.press('Escape')
        test.skip(
          true,
          'the new draft has required fields with no value to copy from an earlier report: publish a report on the shielded project'
        )
      }
      await save.click()
      await expect(panel).toBeHidden({ timeout: 60_000 })

      // The draft is in the project's own list, and nothing of the project is in the hub's.
      await expect
        .poll(async () => (await draftReports(page, projectUrl!, projectUrl!)).length, {
          timeout: 30_000
        })
        .toBeGreaterThan(0)
      expect(await hubItemsOfProject(page, list, site)).toEqual([])

      webPart = await statusWebPart(page)
      await expect(create, 'a draft exists, so no second one can be created').toBeDisabled({
        timeout: 30_000
      })
      const remove = deleteReportButton(webPart)
      await expect(remove).toBeEnabled({ timeout: 30_000 })
      await remove.click()
      await expect(
        newReportButton(await statusWebPart(page)),
        'the draft is gone, so a new one can be created'
      ).toBeEnabled({ timeout: 60_000 })
    } finally {
      await deleteOwnDraftReports(page, projectUrl!, started, projectUrl!)
    }
  })

  test('the project information is marked shielded, and the hub has no entry of the project', async ({
    page,
    openPage,
    resolvePage
  }) => {
    await openPage(await resolvePage(projectUrl!, ['ProjectHome.aspx', 'Hjem.aspx', 'Home.aspx']))
    const info = webPartByAlias(page, 'ProjectInformation').first()
    await expect(info).toBeVisible({ timeout: 60_000 })
    await expect(info.getByText(SHIELDED).first()).toBeVisible({ timeout: 60_000 })
    // Its owner edits it: the action is there, read from the project's own properties.
    await expect(info.getByRole('button', { name: /^Rediger/ }).first()).toBeVisible({
      timeout: 60_000
    })
    const [projects, site] = await Promise.all([
      listTitle(page, hub, /^(prosjekter|projects)$/i),
      siteId(page, projectUrl!)
    ])
    expect(await hubItemsOfProject(page, projects, site)).toEqual([])
  })

  test('the timeline says that a shielded project has no timeline items of its own', async ({
    page,
    openPage,
    resolvePage
  }) => {
    await openPage(
      await resolvePage(projectUrl!, [
        'Prosjekttidslinje.aspx',
        'ProjectTimeline.aspx',
        'Tidslinje.aspx',
        'Timeline.aspx'
      ])
    )
    await expect(page.locator(WEB_PART).first()).toBeVisible({ timeout: 60_000 })
    await expect(
      page
        .getByText(
          /prosjektet er skjermet\. tidslinjeelementer|the project is shielded\. timeline items/i
        )
        .first()
    ).toBeVisible({ timeout: 60_000 })
  })

  test('the portfolio overview lists the project from its own properties', async ({
    page,
    openPage,
    resolvePage
  }) => {
    test.setTimeout(120_000)
    const { title, hoursSinceChange } = await projectProperties(page)
    await openPage(await resolvePage(hub, ['Porteføljeoversikt.aspx', 'PortfolioOverview.aspx']))
    const overview = webPart(page, /porteføljeoversikt|portfolio overview/i).first()
    await expect(overview).toBeVisible({ timeout: 60_000 })
    await expect(page.getByRole('grid').or(page.getByRole('table')).first()).toBeVisible({
      timeout: 60_000
    })
    const search = overview
      .getByRole('searchbox')
      .or(overview.getByPlaceholder(/søk|search/i))
      .first()
    await search.fill(title)
    const row = overview.getByRole('row').filter({ hasText: title }).first()
    const listed = await row
      .waitFor({ state: 'visible', timeout: 30_000 })
      .then(() => true)
      .catch(() => false)
    // The portfolio finds a shielded project by search, which takes some time to index a new or
    // changed properties item; past the grace a miss is a failure.
    test.skip(
      !listed && hoursSinceChange < INDEXING_GRACE_HOURS,
      `search has not indexed the project's properties yet (changed ${hoursSinceChange.toFixed(1)} hours ago)`
    )
    expect(listed, `the portfolio overview does not list «${title}»`).toBe(true)
  })
})
