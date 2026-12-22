import { Locator } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { baseURL } from '../../playwright.config'
import { scanAccessibility, SURFACES } from '../fixtures/a11y'
import { WEB_PART, expect, test, webPart, webPartByAlias } from '../fixtures/pp365'

/**
 * Read-only smoke of the portfolio hub: the pages load, the SPFx canvas renders, the web parts the
 * test channel deploys mount, and the browser reports no missing-module errors.
 *
 * Page names differ between Norwegian and English provisioning, so each test resolves its page from
 * the hub's own SitePages library (first existing candidate wins; E2E_PAGE_* overrides come first)
 * and skips with the list of existing pages when none matches.
 */
const hub = baseURL.replace(/\/+$/, '')
const candidates = (override: string | undefined, ...names: string[]) =>
  override ? [override.replace(/^SitePages\//i, ''), ...names] : names

const PAGES = {
  home: candidates(process.env.E2E_PAGE_HOME, 'Home.aspx', 'Hjem.aspx'),
  overview: candidates(
    process.env.E2E_PAGE_OVERVIEW,
    'Porteføljeoversikt.aspx',
    'PortfolioOverview.aspx'
  ),
  // The hub has no status page of its own; the aggregation web part sits on the delivery, the
  // uncertainty and the experience-log pages, which the hub template provisions.
  aggregation: candidates(
    process.env.E2E_PAGE_AGGREGATION,
    'Leveranseoversikt.aspx',
    'DeliveryOverview.aspx',
    'Usikkerhetsoversikt.aspx',
    'UncertaintyOverview.aspx',
    'Erfaringslogg.aspx',
    'ExperienceLog.aspx'
  ),
  timeline: candidates(
    process.env.E2E_PAGE_TIMELINE,
    'Prosjekttidslinje.aspx',
    'ProjectTimeline.aspx',
    'Tidslinje.aspx',
    'Timeline.aspx'
  ),
  benefits: candidates(
    process.env.E2E_PAGE_BENEFITS,
    'Nytteoversikt.aspx',
    'Gevinstoversikt.aspx',
    'BenefitOverview.aspx'
  )
}

test.describe('portfolio hub', () => {
  test('home page mounts its web parts', async ({ page, openPage, resolvePage }) => {
    await openPage(await resolvePage(hub, PAGES.home))
    await expect(page).toHaveTitle(/.+/)
    // Home is a canvas page with several PP365 web parts (latest projects, project list, news).
    await expect
      .poll(async () => page.locator(WEB_PART).count(), { timeout: 60_000 })
      .toBeGreaterThanOrEqual(2)
  })

  test("the project list's search box and cards take the web part's width", async ({
    page,
    openPage,
    resolvePage
  }) => {
    await openPage(await resolvePage(hub, PAGES.home))
    const projectList = webPartByAlias(page, 'ProjectListWebPart')
    const search = projectList.getByRole('searchbox').first()
    await expect(search).toBeVisible({ timeout: 60_000 })
    // It stayed at 227 px on every width until 1.15.1: the project list's own command bar had
    // `width: inherit`, which takes only `auto` from a flex item. The box and the toolbar share
    // the row, the gap between them all that is left.
    const { box, toolbar, row } = await search.evaluate((input) => {
      const width = (element: Element | null | undefined) =>
        element?.getBoundingClientRect().width ?? 0
      const commands = input.closest('[class*="commands_"]')
      return {
        box: width(input.closest('.fui-SearchBox')),
        toolbar: width(commands?.querySelector(':scope > .fui-FluentProvider')),
        row: width(commands)
      }
    })
    expect(box + toolbar, 'the search box fills the row beside the toolbar').toBeGreaterThan(
      row - 20
    )
    // The cards kept 240 px in at most 1024 until 1.16, and left the right of a wider web part
    // empty: a row of them ends where the search row does, less the room for its shadow. The
    // search box is enabled once the projects are there; the selection may show none, or a list.
    await expect(search).toBeEnabled({ timeout: 60_000 })
    const cards = await projectList.evaluate((root) => {
      const rowRight = root.querySelector('[class*="commands_"]')!.getBoundingClientRect().right
      const boxes = Array.from(root.querySelectorAll('.fui-Card')).map((card) =>
        card.getBoundingClientRect()
      )
      const firstRow = boxes.filter((card) => Math.abs(card.top - boxes[0].top) < 2)
      return {
        count: firstRow.length,
        left: firstRow.length ? rowRight - Math.max(...firstRow.map((card) => card.right)) : 0
      }
    })
    test.info().annotations.push({ type: 'cards', description: `${cards.count} in the first row` })
    if (cards.count > 0) {
      expect(cards.left, 'the cards end where the search row does').toBeGreaterThanOrEqual(0)
      expect(cards.left, 'the cards end where the search row does').toBeLessThanOrEqual(16)
    }
  })

  test('portfolio overview renders its list', async ({ page, openPage, resolvePage }) => {
    await openPage(await resolvePage(hub, PAGES.overview))
    await expect(webPart(page, /porteføljeoversikt|portfolio overview/i).first()).toBeVisible()
    // The overview renders a Fluent list; grid/table are its stable roles.
    await expect(page.getByRole('grid').or(page.getByRole('table')).first()).toBeVisible({
      timeout: 60_000
    })
    const overview = page.locator(WEB_PART).first()
    // A column name stays on one line inside its column and ends in an ellipsis, and the header
    // shows no resize grip of the browser's own (columns resize from the handle at the edge).
    // This is CSS, which no unit test applies, so it is read from the browser.
    const headerStyle = await overview
      .getByRole('columnheader', { name: /^tittel|^title/i })
      .first()
      .getByRole('button')
      .first()
      .evaluate((button) => {
        const name = button.querySelector('[title]')
        return {
          resize: getComputedStyle(button).resize,
          overflow: getComputedStyle(button).overflow,
          name:
            name && `${getComputedStyle(name).whiteSpace} ${getComputedStyle(name).textOverflow}`
        }
      })
    expect(headerStyle).toEqual({ resize: 'none', overflow: 'hidden', name: 'nowrap ellipsis' })
    // Searching narrows the list: the results counter reports 0 of N for a nonsense term. This
    // exercises the toolbar (a covered or dead search box fails the fill) and the list binding.
    // Scoped to the web part: the page also has SharePoint's suite bar search box.
    const search = overview
      .getByRole('searchbox')
      .or(overview.getByPlaceholder(/søk|search/i))
      .first()
    await search.fill('zzz-e2e-ingen-treff')
    await expect(overview.getByText(/^viser 0 av \d+|^showing 0 of \d+/i)).toBeVisible({
      timeout: 20_000
    })
    await search.clear()
    // The filter panel is wired through a props object that the toolbar spreads, which type
    // checking does not see into, so only opening it here proves the wiring survives a rename.
    await overview.getByRole('button', { name: /^filtrer$|^filter$/i }).click()
    await expect(
      page.getByRole('dialog').getByRole('heading', { name: /^filtr|^filter/i })
    ).toBeVisible()
    await page.keyboard.press('Escape')
  })

  test('portfolio overview exports its list to an Excel file', async ({
    page,
    openPage,
    resolvePage
  }) => {
    await openPage(await resolvePage(hub, PAGES.overview))
    const overview = page.locator(WEB_PART).first()
    await expect(overview.getByRole('grid').or(overview.getByRole('table')).first()).toBeVisible({
      timeout: 60_000
    })
    // The button is a web part property ("Vis eksport til Excel-knapp"). The hub template turns it
    // on, but an installation can have it off, so it is looked for once the toolbar has rendered.
    await expect(overview.getByRole('toolbar').first().getByRole('button').first()).toBeVisible({
      timeout: 30_000
    })
    const exportButton = overview.getByRole('button', {
      name: /^eksporter til excel$|^export to excel$/i
    })
    test.skip(
      (await exportButton.count()) === 0,
      'The overview shows no export button: turn on "Vis eksport til Excel-knapp" in its properties'
    )
    // Only here does the export run as users run it: the browser takes SheetJS's ES module build
    // through webpack, while Jest takes its CommonJS build in Node.
    const download = page.waitForEvent('download')
    await exportButton.first().click()
    const file = await download
    expect(file.suggestedFilename()).toMatch(/\.xlsx$/)
    // An xlsx file is a ZIP package. The entry names are stored uncompressed, whichever way the
    // parts themselves are compressed, so the workbook and its first sheet can be found as text.
    const bytes = readFileSync(await file.path())
    expect(bytes.subarray(0, 4).toString('latin1')).toBe('PK\u0003\u0004')
    expect(bytes.includes('xl/workbook.xml')).toBe(true)
    expect(bytes.includes('xl/worksheets/sheet1.xml')).toBe(true)
  })

  test('portfolio aggregation page mounts its web part', async ({
    page,
    openPage,
    resolvePage
  }) => {
    await openPage(await resolvePage(hub, PAGES.aggregation))
    // A single web part page, so no feature tag to find the web part by: it is the one mounted
    // web part, past its loading state when its list (a grid) or, with nothing to aggregate, the
    // message shows.
    const aggregation = page.locator(WEB_PART).first()
    await expect(
      aggregation
        .getByRole('grid')
        .or(aggregation.getByText(/ingen|no items|fant ingen/i))
        .first()
    ).toBeVisible({ timeout: 60_000 })
  })

  test('project timeline page loads and its controls can be reached', async ({
    page,
    openPage,
    resolvePage
  }) => {
    await openPage(await resolvePage(hub, PAGES.timeline))
    await expect(webPart(page, /tidslinje|timeline/i).first()).toBeVisible()
    // The timeline is react-calendar-timeline; its group list holds one link per project. A trial
    // click runs Playwright's actionability checks (visible, stable, not covered by another
    // element) without navigating, which is exactly what a stylesheet or z-index regression breaks:
    // when the library's CSS lost its class names, the header covered these links.
    const firstProjectLink = page.locator('.react-calendar-timeline a[href]').first()
    await expect(firstProjectLink).toBeVisible({ timeout: 60_000 })
    await firstProjectLink.click({ trial: true })
    // The filter toolbar button must open its panel and close again, and the focus go back to
    // it: the panel opens from state, with no trigger of Fluent's to return it to (#1788).
    const filter = page
      .locator(WEB_PART)
      .first()
      .getByRole('button', { name: /^filtrer$|^filter$/i })
    await filter.click()
    // The filter panel's own root has no box, so the visible proof is its heading.
    // The level is deliberately not asserted: it is the panel implementation's
    // choice (v8 rendered an h1, the v9 drawer renders an h2) and not a contract.
    const panelHeading = page.getByRole('dialog').getByRole('heading', { name: /^filtr|^filter/i })
    await expect(panelHeading).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panelHeading).toBeHidden({ timeout: 10_000 })
    await expect(
      filter,
      'closing the filter panel gives the focus back to its button'
    ).toBeFocused()
  })

  test("the project timeline's items open from the keyboard, and its scroll area takes focus (#1788)", async ({
    page,
    openPage,
    resolvePage
  }) => {
    await openPage(await resolvePage(hub, PAGES.timeline))
    const timeline = page.locator('.react-calendar-timeline').first()
    // The calendar renders its scroll area itself; the timeline names it and puts it in the tab
    // order through the calendar's `scrollRef`, so the arrow keys scroll it (WCAG 2.1.1).
    const scrollArea = timeline.getByRole('group', {
      name: /rull i tid med piltastene|scroll in time with the arrow keys/i
    })
    await expect(scrollArea).toBeVisible({ timeout: 60_000 })
    await expect(scrollArea).toHaveAttribute('tabindex', '0')
    // An item is a button: Enter opens its details, and Escape closes them and gives focus back
    // to the item, which the popover, opened without a trigger of Fluent's, would not.
    const item = timeline.locator('.rc-item[role="button"]').first()
    await expect(item).toBeVisible({ timeout: 60_000 })
    await item.focus()
    await page.keyboard.press('Enter')
    const details = page.locator(SURFACES.popover)
    await expect(details).toBeVisible()
    // The details take the focus, link or none, so a screen reader hears them open.
    await expect(details, 'the details take the focus as they open').toBeFocused()
    await scanAccessibility(page, {
      component: 'TimelineDetailsPopover',
      include: [SURFACES.popover]
    })
    await page.keyboard.press('Escape')
    await expect(details).toBeHidden()
    await expect(item).toBeFocused()
    // Tab goes from the scroll area to the first item, and Shift+Tab from it back: SharePoint's
    // own Tab handling went from the scroll area past the items, and round them (#1788).
    await scrollArea.focus()
    await page.keyboard.press('Tab')
    await expect(item, 'Tab from the scroll area reaches the first item').toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(scrollArea, 'Shift+Tab from the first item reaches the scroll area').toBeFocused()
  })

  test('the merged view, where the overview offers it, reads every hub (#1788)', async ({
    page,
    openPage,
    resolvePage
  }) => {
    test.setTimeout(180_000)
    await openPage(await resolvePage(hub, PAGES.overview))
    const overview = page.locator(WEB_PART).first()
    await expect(overview.getByRole('columnheader').first()).toBeVisible({ timeout: 60_000 })
    // «Vis alle hubber» is in the portfolio selector when the web part has several portfolios,
    // or in the view selector when it is set to show it there.
    const selectors = [
      overview.getByRole('button', { name: /velg en portefølje|select the portfolio/i }),
      overview.getByRole('button', { name: /porteføljevisninger|portfolio views/i })
    ]
    const merged = /^vis alle hubber$|^show all hubs$/i
    let opener: Locator | undefined
    for (const selector of selectors) {
      if ((await selector.count()) === 0) continue
      await selector.click()
      const menu = page.locator(SURFACES.menu).last()
      await expect(menu).toBeVisible()
      if ((await menu.getByRole('menuitem', { name: merged }).count()) > 0) {
        opener = selector
        break
      }
      await page.keyboard.press('Escape')
      await expect(menu).toBeHidden()
    }
    test.skip(
      !opener,
      'the overview offers no merged view: one portfolio, or the view selector is not set to show it'
    )
    await page.locator(SURFACES.menu).last().getByRole('menuitem', { name: merged }).click()
    // The selector says what shows, and the list is read again.
    await expect(opener!).toHaveAccessibleName(/vis alle hubber|show all hubs/i)
    await expect(overview.locator('[class*="resultsCount"]').first()).toHaveText(
      /viser [1-9]\d* av \d+|showing [1-9]\d* of \d+/i,
      { timeout: 60_000 }
    )
    // Every hub was read: a hub that could not be is told above the list, where it used to be
    // left out in silence.
    await expect(
      overview.getByText(/ikke alle hubber kunne hentes|not every hub could be read/i),
      'a hub of the merged view could not be read'
    ).toHaveCount(0)
  })

  test('benefit overview page loads', async ({ page, openPage, resolvePage }) => {
    await openPage(await resolvePage(hub, PAGES.benefits))
    await expect(webPart(page, /nytte|benefit/i).first()).toBeVisible()
    const filter = page
      .locator(WEB_PART)
      .first()
      .getByRole('button', { name: /^filtrer$|^filter$/i })
    await filter.click()
    // The filter panel's own root has no box, so the visible proof is its heading.
    // The level is deliberately not asserted: it is the panel implementation's
    // choice (v8 rendered an h1, the v9 drawer renders an h2) and not a contract.
    const panelHeading = page.getByRole('dialog').getByRole('heading', { name: /^filtr|^filter/i })
    await expect(panelHeading).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panelHeading).toBeHidden({ timeout: 10_000 })
    await expect(
      filter,
      'closing the filter panel gives the focus back to its button'
    ).toBeFocused()
  })

  test('footer application customizer renders the version', async ({
    page,
    openPage,
    resolvePage
  }) => {
    await openPage(await resolvePage(hub, PAGES.home))
    // PortfolioExtensions' footer shows the installed version on every hub page, so it doubles as
    // the extension bundle check.
    await expect(page.getByText(/versjon|version/i).first()).toBeVisible({ timeout: 60_000 })
  })
})
