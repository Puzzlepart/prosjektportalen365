// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The library's form, panel and item hook are stand-ins
// (`../__fixtures__/standIns.ts`), which this mock takes from a module that does not import the
// library.
jest.mock('pp365-shared-library', () => ({
  __esModule: true,
  ...jest.requireActual('pp365-shared-library'),
  ...jest.requireActual('../__fixtures__/standIns').sharedLibraryStandIns()
}))

import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { announced } from 'pp365-jest-config/lib/announce'
import { startTestTelemetry } from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import { adapter, LIST, processorAdapter, renderModule } from '../__fixtures__/ideaModule'
import { resetModuleTest } from '../__fixtures__/standIns'

/**
 * The way back from an idea's page (D97): «Tilbake» to where the idea was opened from, and the
 * overview as the user left it; the ideas before and after it (D109); who reported it and when it was
 * last changed (D108); and where the module shows a rejected idea (D98). What else an idea's page
 * shows is in `IdeaModule.test.tsx`, and what the user does there in `IdeaModule.actions.test.tsx`.
 */
describe('IdeaPage, the way back', () => {
  beforeEach(() => {
    resetModuleTest()
    startTestTelemetry()
  })

  const title = strings.Idea.ViewAllTitle
  const overview = () => screen.findByRole('grid', { name: title })
  const search = () => screen.getByRole('searchbox', { name: strings.Idea.SearchPlaceholder })
  const ideaTitle = (name: string) => screen.findByRole('heading', { level: 2, name })
  const back = () => screen.getByRole('button', { name: strings.Idea.BackText })
  const titlesInGrid = async () =>
    within(await overview())
      .getAllByRole('link')
      .map((link) => link.textContent)

  it('goes back to the overview with its search and filters, and gives the idea its focus back (WCAG 2.4.3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    window.location.hash = '#view=all'
    renderModule()
    await overview()
    fireEvent.click(screen.getByRole('button', { name: strings.FilterText }))
    // The phase «Godkjent»: the decision has a filter of the same name after it.
    fireEvent.click(screen.getAllByRole('checkbox', { name: 'Godkjent', hidden: true })[0])
    await user.type(search(), 'tak')
    await waitFor(async () => expect(await titlesInGrid()).toEqual(['Grønt tak']))

    await user.click(within(await overview()).getByRole('link', { name: 'Grønt tak' }))
    expect(await ideaTitle('Grønt tak')).toHaveFocus()
    // Behind the idea the overview is out of sight and out of reach.
    expect(screen.queryByRole('grid', { name: title })).toBeNull()
    expect(document.querySelector('.overview')).toHaveAttribute('inert')
    expect(back()).toHaveAttribute('title', format(strings.Idea.BackToViewText, title))

    await user.click(back())
    expect(await titlesInGrid()).toEqual(['Grønt tak'])
    expect(search()).toHaveValue('tak')
    expect(document.querySelector('.overview')).not.toHaveAttribute('inert')
    expect(within(await overview()).getByRole('link', { name: 'Grønt tak' })).toHaveFocus()
    expect(window.location.hash).toBe('#view=all')
  })

  it("keeps the search from the menu's view too, from one idea to the next, and starts anew from the start page", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    window.location.hash = '#view=all'
    renderModule()
    await overview()
    await user.type(search(), 'sol')
    await waitFor(async () => expect(await titlesInGrid()).toEqual(['Solceller på taket']))
    const menu = screen.getByRole('navigation')
    await user.click(within(menu).getByRole('link', { name: 'Sykkelparkering' }))
    await ideaTitle('Sykkelparkering')
    await user.click(within(menu).getByRole('link', { name: 'Grønt tak' }))
    await ideaTitle('Grønt tak')
    await user.click(within(menu).getByRole('link', { name: title }))
    expect(await titlesInGrid()).toEqual(['Solceller på taket'])
    expect(search()).toHaveValue('sol')

    await user.click(within(menu).getByRole('link', { name: strings.Idea.StartNavText }))
    await user.click(await screen.findByRole('link', { name: 'Alle ideer 3 ideer' }))
    await overview()
    expect(search()).toHaveValue('')
  })

  it('goes back to the start page for an idea opened there, and to the overview for one its address opened', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const first = renderModule({ dataAdapter: processorAdapter() })
    await ideaTitle(strings.Idea.StartPageHeading)
    const latest = screen.getByRole('grid', { name: strings.Idea.LatestIdeasHeading })
    const [link] = within(latest).getAllByRole('link')
    const name = link.textContent
    await user.click(link)
    await ideaTitle(name)
    // Never opened, the overview is not drawn behind the idea.
    expect(document.querySelector('.overview')).toBeNull()
    expect(back()).toHaveAttribute('title', strings.Idea.BackToStartText)
    await user.click(back())
    await ideaTitle(strings.Idea.StartPageHeading)
    expect(screen.getByRole('link', { name })).toHaveFocus()
    first.unmount()

    window.location.hash = '#ideaId=2'
    renderModule()
    await ideaTitle('Solceller på taket')
    await user.click(back())
    expect(await titlesInGrid()).toHaveLength(3)
  })

  it('has a way back from an idea that is not in the list', async () => {
    window.location.hash = '#ideaId=99'
    renderModule()
    await screen.findByText(strings.Idea.NoIdeaFoundTitle)
    fireEvent.click(back())
    expect(await overview()).toBeInTheDocument()
  })
})

describe('IdeaPage, the ideas before and after (D109)', () => {
  beforeEach(() => {
    resetModuleTest()
    startTestTelemetry()
  })

  const title = strings.Idea.ViewAllTitle
  const ideaTitle = (name: string) => screen.findByText(name, { selector: 'h2' })
  const pager = () => document.querySelector<HTMLElement>('.ideaPager')
  /** What the pager shows: the button back, the idea's place, the button on; «–» for no idea. */
  const shown = () => {
    const [previous, place, next] = Array.from(pager().children)
    const nameOf = (link: Element) =>
      link.getAttribute('aria-disabled') === 'true' ? '–' : link.getAttribute('aria-label')
    return [nameOf(previous), place.textContent, nameOf(next)]
  }
  const [previousText, nextText] = [strings.Idea.PreviousIdeaText, strings.Idea.NextIdeaText]
  const goOn = () => fireEvent.click(pager().lastElementChild)

  it('goes through the ideas in the order of the overview they were opened from, keeps the focus on the button and tells which idea it is (WCAG 2.4.3, 4.1.3)', async () => {
    window.location.hash = '#view=all'
    renderModule()
    const grid = await screen.findByLabelText(title, { selector: '[role=grid]' })
    // The search leaves two of the three, the newest first.
    fireEvent.change(screen.getByPlaceholderText(strings.Idea.SearchPlaceholder), {
      target: { value: 'tak' }
    })
    await waitFor(() => expect(within(grid).queryByText('Sykkelparkering')).toBeNull())
    fireEvent.click(within(grid).getByText('Solceller på taket').closest('a'))
    await ideaTitle('Solceller på taket')
    expect(pager()).toHaveAttribute('aria-label', format(strings.Idea.PagerLabel, title))
    expect(shown()).toEqual(['–', '1 av 2', `${nextText}: Grønt tak`])

    const next = pager().lastElementChild as HTMLElement
    expect(next).toHaveAttribute('href', '#view=all&ideaId=3')
    next.focus()
    goOn()
    await ideaTitle('Grønt tak')
    // The last one: the button stays, as a link that is disabled, with the focus.
    expect(shown()).toEqual([`${previousText}: Solceller på taket`, '2 av 2', '–'])
    expect(pager().lastElementChild).toHaveFocus()
    expect(pager().lastElementChild).toHaveAttribute('role', 'link')
    await waitFor(() => expect(announced()).toContain('Grønt tak, idé 2 av 2'))
    goOn()
    expect(window.location.hash).toBe('#view=all&ideaId=3')

    // An idea the search leaves out, from the menu: the view's own order.
    fireEvent.click(screen.getByText('Sykkelparkering', { selector: 'a' }))
    await ideaTitle('Sykkelparkering')
    expect(shown()).toEqual([`${previousText}: Grønt tak`, '3 av 3', '–'])
  })

  it("has the view's own order for an idea its address opened, and goes on from an idea that leaves its queue once it is recommended", async () => {
    // Two ideas wait for a recommendation, the newest first.
    const other = { Id: 4, Title: 'Ladestasjoner', Created: '2026-12-05' }
    window.location.hash = '#view=recommend&ideaId=4'
    renderModule({
      dataAdapter: {
        ...processorAdapter(),
        getIdeaProcessData: jest.fn(() =>
          Promise.resolve({ ...LIST, listItems: [...LIST.listItems, other] })
        ),
        getIdea: jest.fn(() => Promise.resolve({ ...other, GtIdeaRecommendation: 'Anbefalt' }))
      }
    })
    await ideaTitle('Ladestasjoner')
    expect(shown()).toEqual(['–', '1 av 2', `${nextText}: Sykkelparkering`])
    fireEvent.click(screen.getByText(strings.Idea.SetRecommendationText).closest('button'))
    const dialog = (
      await screen.findByText(strings.Idea.SetRecommendationText, { selector: 'h2' })
    ).closest<HTMLElement>('[role=dialog]')
    fireEvent.click(within(dialog).getByLabelText('Godkjenn'))
    fireEvent.change(within(dialog).getByLabelText('Kommentar til anbefaling', { exact: false }), {
      target: { value: 'Godt forslag' }
    })
    fireEvent.click(within(dialog).getByText(strings.SaveButtonLabel).closest('button'))
    await screen.findByText(strings.Idea.WaitingForScoringText)
    expect(shown()).toEqual(['–', '1 av 2', `${nextText}: Sykkelparkering`])
    goOn()
    await ideaTitle('Sykkelparkering')
    expect(shown()).toEqual([`${previousText}: Ladestasjoner`, '2 av 2', '–'])
  })

  it('shows no pager for an idea alone in its view', async () => {
    window.location.hash = '#view=mine&ideaId=1'
    renderModule()
    await ideaTitle('Sykkelparkering')
    expect(pager()).toBeNull()
  })
})

describe('IdeaPage, who reported the idea and when it was last changed (D108)', () => {
  beforeEach(() => {
    resetModuleTest()
    startTestTelemetry()
  })

  /** The facts under the title, each «name: value». */
  const facts = () =>
    Array.from(document.querySelectorAll('.facts > div')).map(
      (fact) => `${fact.querySelector('dt').textContent}: ${fact.querySelector('dd').textContent}`
    )

  it('shows them under the title, and not among the fields', async () => {
    const reported = {
      ...LIST.listItems[0],
      GtIdeaReporter: 'Kari Nordmann',
      Modified: '2025-12-04T09:00:00Z',
      Editor: 'Ola Hansen'
    }
    window.location.hash = '#ideaId=1'
    renderModule({
      dataAdapter: adapter({
        getIdeaProcessData: jest.fn(() => Promise.resolve({ ...LIST, listItems: [reported] }))
      })
    })
    await screen.findByText('Sykkelparkering', { selector: 'h2' })
    expect(facts()).toEqual(['Innmelder: Kari Nordmann', 'Sist endret: 4. des. 2025 av Ola Hansen'])
    expect(screen.getAllByText('Innmelder')).toHaveLength(1)
  })

  it('says nothing of a reporter the idea does not have', async () => {
    window.location.hash = '#ideaId=1'
    renderModule()
    await screen.findByText('Sykkelparkering', { selector: 'h2' })
    expect(facts()).toEqual([expect.stringMatching(/^Sist endret: 4\. des\./)])
    expect(screen.queryByText('Innmelder')).toBeNull()
  })
})

describe('a rejected idea (D98)', () => {
  beforeEach(() => {
    resetModuleTest()
    startTestTelemetry()
  })

  /** The phase bar's steps, the current one marked. */
  const steps = () =>
    Array.from(document.querySelectorAll(`ol[aria-label="${strings.Idea.PhasesLabel}"] > li`)).map(
      (step) => `${step.textContent}${step.getAttribute('aria-current') ? ' *' : ''}`
    )

  /** The menu's groups, and the ideas of the last one. */
  const menu = () => {
    const nav = document.querySelector<HTMLElement>('.fui-NavDrawer')
    const groups = Array.from(nav.querySelectorAll<HTMLElement>('.fui-NavCategoryItem'))
    return {
      groups: groups.map((group) => group.textContent),
      isLastOpen: groups[groups.length - 1].getAttribute('aria-expanded') === 'true',
      ideas: Array.from(nav.querySelectorAll('.fui-NavSubItem')).map((idea) => idea.textContent)
    }
  }

  it('moves to «Avvist», last in the menu, as a processor rejects it, ends its phases there, and can be given a new recommendation', async () => {
    window.location.hash = '#view=mine&ideaId=1'
    renderModule({ dataAdapter: processorAdapter() })
    await screen.findByText('Sykkelparkering', { selector: 'h2' })
    expect(menu()).toEqual({
      groups: ['Registrert'],
      isLastOpen: true,
      ideas: ['Sykkelparkering']
    })
    fireEvent.click(screen.getByText(strings.Idea.SetRecommendationText).closest('button'))
    const dialog = (
      await screen.findByText(strings.Idea.SetRecommendationText, { selector: 'h2' })
    ).closest<HTMLElement>('[role=dialog]')
    fireEvent.click(within(dialog).getByLabelText('Avvis'))
    fireEvent.change(within(dialog).getByLabelText('Kommentar til anbefaling', { exact: false }), {
      target: { value: 'Dekkes av et annet prosjekt' }
    })
    fireEvent.click(within(dialog).getByText(strings.SaveButtonLabel).closest('button'))
    await waitFor(() => expect(steps()).toEqual(['Registrert, gjennomført', 'Avvist *']))
    // The recommendation and its comment, at the top of the page (D108).
    expect(
      screen.getByText('Anbefaling: Avslått', { selector: 'h3' }).nextElementSibling
    ).toHaveTextContent('Dekkes av et annet prosjekt')
    // The group turned up as the idea did, open as the others.
    expect(menu()).toEqual({ groups: ['Avvist'], isLastOpen: true, ideas: ['Sykkelparkering'] })
    expect(
      screen.getByText(strings.Idea.SetRecommendationText, { selector: 'button' })
    ).toBeInTheDocument()

    fireEvent.click(screen.getByText(strings.Idea.StartNavText).closest('a'))
    const latest = await screen.findByLabelText(strings.Idea.LatestIdeasHeading, {
      selector: '[role=grid]'
    })
    expect(within(latest).getByText('Avvist')).toBeInTheDocument()
  })

  it('has been in processing when the decision rejects it, comes after the other ideas, and waits in no queue', async () => {
    const rejected = { ...LIST.listItems[1], GtIdeaDecision: 'Ikke godkjent' }
    const listItems = [LIST.listItems[0], rejected, LIST.listItems[2]]
    window.location.hash = '#view=all&ideaId=2'
    renderModule({
      dataAdapter: adapter({
        getIdeaProcessData: jest.fn(() => Promise.resolve({ ...LIST, listItems })),
        getIdeaPermissions: jest.fn(() => Promise.resolve({ canAdd: true, isProcessor: true }))
      })
    })
    await screen.findByText('Solceller på taket', { selector: 'h2' })
    expect(steps()).toEqual(['Registrert, gjennomført', 'I behandling, gjennomført', 'Avvist *'])
    expect(menu()).toEqual({
      groups: ['Registrert', 'Godkjent', 'Avvist'],
      isLastOpen: true,
      ideas: ['Sykkelparkering', 'Grønt tak', 'Solceller på taket']
    })
    // The decision may be set anew.
    expect(screen.getByText(strings.Idea.SetDecisionText)).toBeInTheDocument()
    fireEvent.click(screen.getByText(strings.Idea.StartNavText).closest('a'))
    for (const title of [strings.Idea.ViewScoreTitle, strings.Idea.ViewDecideTitle]) {
      expect(await screen.findByLabelText(`${title} 0 ideer`)).toBeInTheDocument()
    }
  })
})
