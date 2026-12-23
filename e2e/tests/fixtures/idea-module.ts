import { Locator, Page } from '@playwright/test'
import { scanAccessibility, SURFACES } from './a11y'
import { channelWebPartSelector, expect, test } from './pp365'
import { addItem, deleteItem, listItems, listWithField, restGet } from './rest'

/**
 * The idea flow in the idea module (`docs/plans/ideamodule-revamp.md`, slice 11): an idea is
 * registered on the start page, recommended, scored, decided and given project data on its page,
 * and each dialog and drawer is scanned on the way. The flow brings its own idea process where the
 * hub has none on its idea list (D48), and deletes what it made. The shared test hub is upgraded,
 * so its «Standard» names the old lists until someone moves it.
 */

/** The module's page on the hub, by the names it has had. */
export const IDEA_MODULE_PAGES = ['Idemodul.aspx', 'IdeaModule.aspx', 'Idémodul.aspx']

/** The title of every idea the flow registers, to find what an interrupted run left behind. */
export const IDEA_PREFIX = 'E2E idéflyt'

/** The title of every idea process the flow adds, for the same reason. */
export const PROCESS_PREFIX = 'E2E idéprosess'

/** The idea list's titles in the template's languages. */
const IDEA_LIST_TITLES = ['Ideer', 'Ideas']

/** An idea process as the flow uses it. */
export interface IIdeaProcess {
  /** The row's id in Idékonfigurasjon, as the module's address names it. */
  id: number
  /** Idékonfigurasjon's title. */
  configurationList: string
  /** The idea list the process names. */
  listTitle: string
  /** Whether the flow added the process, and deletes it after. */
  isOwn: boolean
  /** The text of the recommendation that approves an idea. */
  approveRecommendation: string
  /** The text of the decision that approves an idea. */
  approveDecision: string
}

/** A row of Idékonfigurasjon, as the flow reads it. */
interface IConfigurationRow {
  Id: number
  Title: string
  GtDescription: string | null
  GtIdeaRegistrationList: string | null
  GtIdeaProcessingList: string | null
  GtIdeaRegistrationChoices: string | null
  GtIdeaProcessingChoices: string | null
}

/**
 * The text of the choice that approves, from a process's choices as Idékonfigurasjon stores them
 * (`{ "approve": { "choice": "Godkjenn", ... }, ... }`), or the first choice.
 *
 * @param json The stored choices
 */
function approveChoice(json: string | null): string | undefined {
  try {
    const choices = JSON.parse(json ?? '{}') as Record<string, { choice?: string }>
    return (choices.approve ?? Object.values(choices)[0])?.choice
  } catch {
    return undefined
  }
}

/** A text for a regular expression, its special characters escaped. */
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * The hub's idea list, by the titles the template gives it, or `undefined` when the hub has none
 * (the templates of 1.16 not applied).
 *
 * @param page The test's page
 * @param hubUrl The hub's URL
 */
export async function findIdeaList(page: Page, hubUrl: string): Promise<string | undefined> {
  for (const title of IDEA_LIST_TITLES) {
    const response = await restGet(
      page,
      `${hubUrl}/_api/web/lists/getbytitle('${title}')?$select=Title`
    )
    if (response.ok()) return title
  }
  return undefined
}

/**
 * The idea process the flow uses (D48): one that already names the idea list alone, or one the
 * flow adds with the texts and choices of the first process that has choices. With `own` it always
 * adds one, as on the shared test hub.
 *
 * @param page The test's page
 * @param hubUrl The hub's URL
 * @param listTitle The idea list
 * @param own Whether to add a process even where one names the idea list
 */
export async function ideaProcess(
  page: Page,
  hubUrl: string,
  listTitle: string,
  own = false
): Promise<IIdeaProcess> {
  const configuration = await listWithField(
    page,
    hubUrl,
    'GtIdeaRegistrationList',
    /idékonfigurasjon|idea configuration/i,
    true
  )
  if (!configuration) throw new Error(`The hub has no idea configuration list: ${hubUrl}`)
  const rows = await listItems<IConfigurationRow>(
    page,
    hubUrl,
    configuration.title,
    '$select=Id,Title,GtDescription,GtIdeaRegistrationList,GtIdeaProcessingList,GtIdeaRegistrationChoices,GtIdeaProcessingChoices&$orderby=Id&$top=100'
  )
  const usesList = (row: IConfigurationRow) =>
    row.GtIdeaRegistrationList?.trim() === listTitle && !row.GtIdeaProcessingList?.trim()
  const existing = own
    ? undefined
    : rows.find(
        (row) =>
          usesList(row) &&
          !row.Title.startsWith(PROCESS_PREFIX) &&
          approveChoice(row.GtIdeaRegistrationChoices) &&
          approveChoice(row.GtIdeaProcessingChoices)
      )
  if (existing) {
    return {
      id: existing.Id,
      configurationList: configuration.title,
      listTitle,
      isOwn: false,
      approveRecommendation: approveChoice(existing.GtIdeaRegistrationChoices)!,
      approveDecision: approveChoice(existing.GtIdeaProcessingChoices)!
    }
  }
  const model = rows.find(
    (row) =>
      approveChoice(row.GtIdeaRegistrationChoices) && approveChoice(row.GtIdeaProcessingChoices)
  )
  if (!model) throw new Error(`No idea process on ${hubUrl} has choices to copy`)
  const id = await addItem(page, hubUrl, configuration.title, {
    Title: `${PROCESS_PREFIX} ${new Date().toISOString()}`,
    GtDescription: model.GtDescription,
    GtIdeaRegistrationList: listTitle,
    GtIdeaProcessingList: null,
    GtIdeaRegistrationChoices: model.GtIdeaRegistrationChoices,
    GtIdeaProcessingChoices: model.GtIdeaProcessingChoices
  })
  return {
    id,
    configurationList: configuration.title,
    listTitle,
    isOwn: true,
    approveRecommendation: approveChoice(model.GtIdeaRegistrationChoices)!,
    approveDecision: approveChoice(model.GtIdeaProcessingChoices)!
  }
}

/**
 * Deletes what the flow made, and what an interrupted run left: the ideas it registered, their
 * rows in Prosjektdata, and the processes it added. A process it found is left as it was.
 *
 * @param page The test's page
 * @param hubUrl The hub's URL
 * @param listTitle The idea list
 * @param process The process the flow used, if it got one
 */
export async function cleanUpIdeaFlow(
  page: Page,
  hubUrl: string,
  listTitle: string,
  process?: IIdeaProcess
) {
  const ideas = await listItems<{ Id: number; GtIdeaProjectDataId: number | null }>(
    page,
    hubUrl,
    listTitle,
    `$select=Id,GtIdeaProjectDataId&$filter=startswith(Title,'${IDEA_PREFIX}')&$top=100`
  )
  let projectDataList: string | undefined
  for (const idea of ideas) {
    if (idea.GtIdeaProjectDataId) {
      projectDataList ??= await lookupListTitle(page, hubUrl, listTitle, 'GtIdeaProjectData')
      if (projectDataList) await deleteItem(page, hubUrl, projectDataList, idea.GtIdeaProjectDataId)
    }
    await deleteItem(page, hubUrl, listTitle, idea.Id)
  }
  const configurationList =
    process?.configurationList ??
    (
      await listWithField(
        page,
        hubUrl,
        'GtIdeaRegistrationList',
        /idékonfigurasjon|idea configuration/i,
        true
      )
    )?.title
  if (!configurationList) return
  const processes = await listItems<{ Id: number }>(
    page,
    hubUrl,
    configurationList,
    `$select=Id&$filter=startswith(Title,'${PROCESS_PREFIX}')&$top=100`
  )
  for (const { Id } of processes) await deleteItem(page, hubUrl, configurationList, Id)
}

/** The title of the list a lookup field points at. */
async function lookupListTitle(page: Page, hubUrl: string, listTitle: string, field: string) {
  const fieldResponse = await restGet(
    page,
    `${hubUrl}/_api/web/lists/getbytitle('${listTitle}')/fields/getbyinternalnameortitle('${field}')?$select=LookupList`
  )
  if (!fieldResponse.ok()) return undefined
  const { LookupList } = (await fieldResponse.json()) as { LookupList: string }
  const listResponse = await restGet(
    page,
    `${hubUrl}/_api/web/lists(guid'${LookupList.replace(/[{}]/g, '')}')?$select=Title`
  )
  if (!listResponse.ok()) return undefined
  return ((await listResponse.json()) as { Title: string }).Title
}

/** The module's web part on the page. */
const ideaModule = (page: Page) => page.locator(channelWebPartSelector('IdeaModuleWebPart'))

/** The phase the idea page marks as the idea's. */
const currentPhase = (page: Page) =>
  ideaModule(page)
    .getByRole('list', { name: /^idéens faser$|^the idea's phases$/i })
    .locator('[aria-current="step"]')

/** The priority in a summary of the scoring: the drawer's, or the idea page's section's. */
const priorityIn = (page: Page, scope: Locator) =>
  scope
    .locator('dl > div')
    .filter({ has: page.getByText(/^prioritering$|^priority$/i) })
    .locator('dd')

/** Saves a dialog or drawer with «Lagre», and waits until it is gone. */
async function saveAndClose(surface: Locator) {
  await surface.getByRole('button', { name: /^lagre$|^save$/i }).click()
  await expect(surface).toBeHidden({ timeout: 60_000 })
}

/**
 * Takes a step on the idea page (D3): opens «Sett anbefaling» or «Sett beslutning», picks the
 * choice that approves, writes the required comment and saves.
 */
async function takeStep(page: Page, name: RegExp, choice: string, component: string) {
  await ideaModule(page).getByRole('button', { name }).click()
  const dialog = page.getByRole('dialog', { name })
  await expect(dialog).toBeVisible({ timeout: 30_000 })
  await scanAccessibility(page, { component, include: [SURFACES.dialog] })
  await dialog.getByRole('radio', { name: choice, exact: true }).check()
  await dialog.getByRole('textbox').fill('Skrevet av e2e-testen')
  await saveAndClose(dialog)
}

/**
 * The idea flow, from the process's start page to project data (D3, D39, D41), as a processor
 * takes it: what each step changes is checked on the idea page, and the priority the scoring
 * drawer shows is what SharePoint computes. Skips when the test user is no processor in the
 * process. Gives the idea's title.
 *
 * @param page The test's page, on the process's start page
 * @param process The process
 */
export async function takeAnIdeaThroughTheFlow(page: Page, process: IIdeaProcess) {
  const module = ideaModule(page)
  const title = `${IDEA_PREFIX} ${new Date().toISOString()}`

  // Register: the start page's button opens the form, and the receipt opens the idea.
  const register = module.getByRole('button', { name: /^registrer ny idé|^register a new idea/i })
  await expect(register).toBeVisible({ timeout: 60_000 })
  await scanAccessibility(page, {
    component: 'IdeaModuleWebPart',
    include: [channelWebPartSelector('IdeaModuleWebPart')]
  })
  await register.click()
  // On a hub with several processes the form names the one the idea goes to.
  const form = page.getByRole('dialog', { name: /^ny idé( i «|$)|^new idea( in “|$)/i })
  await expect(form).toBeVisible({ timeout: 30_000 })
  await scanAccessibility(page, { component: 'IdeaForm', include: [SURFACES.drawer] })
  // Every field the list requires gets the title, which is unique to the run.
  const required = form.locator(
    'input[required], textarea[required], input[aria-required="true"], textarea[aria-required="true"]'
  )
  const count = await required.count()
  expect(count, 'the form has required fields: the title at least').toBeGreaterThan(0)
  for (let index = 0; index < count; index++) await required.nth(index).fill(title)
  await form.getByRole('button', { name: /^registrer$|^register$/i }).click()
  const receipt = page.getByRole('dialog', {
    name: /^idéen er registrert$|^the idea is registered$/i
  })
  await expect(receipt).toBeVisible({ timeout: 60_000 })
  await receipt.getByRole('button', { name: /^se idéen$|^view the idea$/i }).click()
  await expect(module.getByRole('heading', { level: 2, name: title })).toBeVisible({
    timeout: 30_000
  })
  await expect(currentPhase(page)).toHaveText(/registrert|registered/i)

  const recommend = /^sett anbefaling$|^set recommendation$/i
  const canProcess = await module
    .getByRole('button', { name: recommend })
    .waitFor({ state: 'visible', timeout: 20_000 })
    .then(
      () => true,
      () => false
    )
  test.skip(
    !canProcess,
    `the test user is no processor in «${process.listTitle}»: the idea page offers no «Sett anbefaling»`
  )
  await scanAccessibility(page, {
    component: 'IdeaModuleWebPart',
    include: [channelWebPartSelector('IdeaModuleWebPart')]
  })

  // Recommend: the idea goes into processing.
  await takeStep(page, recommend, process.approveRecommendation, 'IdeaStepDialog')
  await expect(currentPhase(page)).toHaveText(/i behandling|in processing/i)

  // Score: every criterion at its first level. The drawer computes the priority as the choices
  // are made, and the page shows what SharePoint computed once it is saved: the two agree.
  await module.getByRole('button', { name: /^vurder idé$|^score idea$/i }).click()
  const drawer = page.getByRole('dialog', {
    name: new RegExp(`^(vurder|score) «${escapeRegExp(title)}»$`, 'i')
  })
  await expect(drawer).toBeVisible({ timeout: 30_000 })
  await scanAccessibility(page, { component: 'IdeaScoringPanel', include: [SURFACES.drawer] })
  const criteria = drawer.getByRole('radiogroup')
  await expect(criteria).toHaveCount(5)
  for (let index = 0; index < 5; index++)
    await criteria.nth(index).getByRole('radio').first().check()
  // With all five set, the preview has a priority, not «Ikke satt» (D12).
  const previewPriority = priorityIn(page, drawer)
  await expect(previewPriority).not.toHaveText(/^\s*$|ikke satt|not set/i)
  const priority = (await previewPriority.innerText()).trim()
  await saveAndClose(drawer)
  const section = module.getByRole('region', { name: /^vurdering$|^scoring$/i })
  await expect(priorityIn(page, section)).toHaveText(priority, { timeout: 30_000 })

  // Decide: the idea is approved.
  await takeStep(
    page,
    /^sett beslutning$|^set decision$/i,
    process.approveDecision,
    'IdeaStepDialog-decision'
  )
  await expect(currentPhase(page)).toHaveText(/godkjent|approved/i)

  // Project data: made at once, and opened in the form; once it is closed, the page offers to edit it.
  await module
    .getByRole('button', { name: /^opprett prosjektdata$|^create project data$/i })
    .click()
  const projectData = page.getByRole('dialog', {
    name: new RegExp(`^(prosjektdata|project data) for «${escapeRegExp(title)}»$`, 'i')
  })
  await expect(projectData).toBeVisible({ timeout: 60_000 })
  await scanAccessibility(page, { component: 'ProjectDataForm', include: [SURFACES.drawer] })
  await projectData
    .getByRole('button', { name: /^lukk$|^close$/i })
    .last()
    .click()
  await expect(projectData).toBeHidden({ timeout: 30_000 })
  await expect(
    module.getByRole('button', { name: /^rediger prosjektdata$|^edit project data$/i })
  ).toBeVisible({ timeout: 30_000 })
  return title
}
