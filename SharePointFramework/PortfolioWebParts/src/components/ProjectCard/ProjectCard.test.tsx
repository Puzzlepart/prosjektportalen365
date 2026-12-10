// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted.
jest.mock('pp365-projectwebparts/lib/components/ProjectInformationPanel', () => ({
  ProjectInformationPanel: () => null
}))
// The read of the hub's phase term sets, which the card's phase badge is drawn by.
const fetchPhaseAppearances = jest.fn()
jest.mock('pp365-shared-library/lib/data/fetchPhaseAppearances', () => ({
  fetchPhaseAppearances: (web: unknown) => fetchPhaseAppearances(web)
}))

import { render, screen, waitFor } from '@testing-library/react'
import strings from 'PortfolioWebPartsStrings'
import {
  buildPhaseAppearances,
  format,
  getPhaseAppearance,
  getPhaseMarkLabel
} from 'pp365-shared-library'
import { TelemetryProvider } from 'pp365-shared-library/lib/telemetry'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import * as React from 'react'
import { ProjectCard } from './ProjectCard'

/**
 * The single project card web part: fetches the one project through the adapter and shows its
 * card with title, phase and people. A fetch that fails is told, and counted once by its code.
 */
const spfxContext = {
  pageContext: {
    web: { absoluteUrl: 'https://contoso.sharepoint.com/sites/hub', id: 'web' },
    site: { id: 'site' },
    user: { email: 'kari@contoso.no' },
    legacyPageContext: { isSiteAdmin: false }
  }
} as any

const PROJECT = {
  title: 'Alfa',
  url: '/sites/alfa',
  hasUserAccess: true,
  phase: 'Konsept',
  data: {},
  primaryUser: { name: 'Kari Nordmann' },
  secondaryUser: { name: 'Ola Nordmann' },
  template: 'Standard'
}

const PHASE_TERM_SET = '11111111-1111-1111-1111-111111111111'

/** A term of the phase term set, with its local properties. */
function phaseTerm(name: string, properties: Record<string, string> = {}) {
  return {
    id: name,
    labels: [{ name, languageTag: 'nb-NO', isDefault: true }],
    localProperties: [
      {
        setId: PHASE_TERM_SET,
        properties: Object.entries(properties).map(([key, value]) => ({ key, value }))
      }
    ]
  } as any
}

const PHASE_APPEARANCES = buildPhaseAppearances([
  {
    termSetId: PHASE_TERM_SET,
    terms: [phaseTerm('Konsept'), phaseTerm('BP2', { DecisionPoint: 'true' })]
  }
])

/** A stand-in for the hub's `sp`, which the phase term sets are read through. */
const sp = { web: { toUrl: () => 'https://contoso.sharepoint.com/sites/hub' } } as any

describe('ProjectCard', () => {
  beforeEach(() => fetchPhaseAppearances.mockReset())

  it("draws the phase as the phase selector's arrow with the phase's letter, where a phase term set has the name", async () => {
    fetchPhaseAppearances.mockResolvedValue(PHASE_APPEARANCES)
    const dataAdapter = { fetchEnrichedProject: jest.fn().mockResolvedValue(PROJECT) }
    const { container } = render(
      <ProjectCard
        dataAdapter={dataAdapter as any}
        projectSiteId='site-1'
        spfxContext={spfxContext}
        sp={sp}
      />
    )
    const badge = await screen.findByRole('img', {
      name: format(strings.NameValueLabel, strings.PhaseLabel, 'Konsept')
    })
    await waitFor(() =>
      expect(container.querySelector('[data-phase-mark="phase"]')).toBeInTheDocument()
    )
    expect(badge).toContainElement(container.querySelector('[data-phase-mark]'))
    expect(badge.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^K$/)
    // The badge still takes the focus, so its tooltip shows to the keyboard (WCAG 2.1.1).
    expect(badge).toHaveAttribute('tabindex', '0')
  })

  it('draws a decision point as the small arrow with its name, and names it as one', async () => {
    fetchPhaseAppearances.mockResolvedValue(PHASE_APPEARANCES)
    const dataAdapter = {
      fetchEnrichedProject: jest.fn().mockResolvedValue({ ...PROJECT, phase: 'BP2' })
    }
    const { container } = render(
      <ProjectCard
        dataAdapter={dataAdapter as any}
        projectSiteId='site-1'
        spfxContext={spfxContext}
        sp={sp}
      />
    )
    const badge = await screen.findByRole('img', {
      name: format(
        strings.NameValueLabel,
        strings.PhaseLabel,
        getPhaseMarkLabel('BP2', getPhaseAppearance(PHASE_APPEARANCES, 'BP2'))
      )
    })
    expect(badge).toContainElement(container.querySelector('[data-phase-mark="decisionPoint"]'))
    expect(badge.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^BP2$/)
  })

  it('keeps the round badge with the first letter for a phase no term set has', async () => {
    fetchPhaseAppearances.mockResolvedValue(PHASE_APPEARANCES)
    const dataAdapter = {
      fetchEnrichedProject: jest.fn().mockResolvedValue({ ...PROJECT, phase: 'Forprosjekt' })
    }
    const { container } = render(
      <ProjectCard
        dataAdapter={dataAdapter as any}
        projectSiteId='site-1'
        spfxContext={spfxContext}
        sp={sp}
      />
    )
    const badge = await screen.findByRole('img', {
      name: format(strings.NameValueLabel, strings.PhaseLabel, 'Forprosjekt')
    })
    await waitFor(() => expect(fetchPhaseAppearances).toHaveBeenCalled())
    expect(badge).toHaveTextContent(/^F$/)
    expect(container.querySelector('[data-phase-mark]')).toBeNull()
  })

  it('fetches the project and shows its card', async () => {
    const dataAdapter = { fetchEnrichedProject: jest.fn().mockResolvedValue(PROJECT) }
    render(
      <ProjectCard
        dataAdapter={dataAdapter as any}
        projectSiteId='site-1'
        spfxContext={spfxContext}
      />
    )
    // The title text only shows once a custom image has loaded; the phase badge and the people
    // are what prove the card is there.
    expect(
      await screen.findByRole('img', {
        name: format(strings.NameValueLabel, strings.PhaseLabel, 'Konsept')
      })
    ).toBeInTheDocument()
    // With the card's fields and people: without the people none was found («Ikke satt»).
    expect(dataAdapter.fetchEnrichedProject).toHaveBeenCalledWith('site-1', undefined, {
      primaryField: 'GtProjectServiceAreaText',
      secondaryField: 'GtProjectTypeText',
      primaryUserField: 'GtProjectOwner',
      secondaryUserField: 'GtProjectManager'
    })
    expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', '/sites/alfa')
  })

  it('fetches the fields and people chosen in its pane', () => {
    const dataAdapter = { fetchEnrichedProject: jest.fn(() => new Promise(() => undefined)) }
    render(
      <ProjectCard
        dataAdapter={dataAdapter as any}
        projectSiteId='site-1'
        spfxContext={spfxContext}
        primaryField='GtProjectPhase'
        secondaryField='GtProjectNumber'
        primaryUserField='GtProjectSponsor'
        secondaryUserField='GtProjectManager'
      />
    )
    expect(dataAdapter.fetchEnrichedProject).toHaveBeenCalledWith('site-1', undefined, {
      primaryField: 'GtProjectPhase',
      secondaryField: 'GtProjectNumber',
      primaryUserField: 'GtProjectSponsor',
      secondaryUserField: 'GtProjectManager'
    })
  })

  it('says it is loading while the project is fetched (WCAG 4.1.2)', () => {
    // It showed nothing until the project came.
    const dataAdapter = { fetchEnrichedProject: jest.fn(() => new Promise(() => undefined)) }
    render(
      <ProjectCard
        dataAdapter={dataAdapter as any}
        projectSiteId='site-1'
        spfxContext={spfxContext}
      />
    )
    // The library's skeleton, named by its strings, which have no typings here.
    expect(screen.getByRole('progressbar', { name: 'Laster...' })).toBeInTheDocument()
  })

  it('says so when the project cannot be fetched (WCAG 3.3.1, 4.1.3), and counts the failure once by its error code', async () => {
    // The failure was not caught, and the web part stayed empty.
    const dataAdapter = {
      fetchEnrichedProject: jest
        .fn()
        .mockRejectedValue(Object.assign(new Error('Tilgang nektet'), { status: 403 }))
    }
    startTestTelemetry()
    render(
      <TelemetryProvider component='ProjectCardWebPart'>
        <ProjectCard
          dataAdapter={dataAdapter as any}
          projectSiteId='site-1'
          spfxContext={spfxContext}
        />
      </TelemetryProvider>
    )
    expect(await screen.findByText(strings.ProjectCard.LoadErrorText)).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(countedTelemetry()).toEqual({
      usage: {},
      errors: { 'ProjectCardWebPart permission_denied 403': 1 },
      timings: {}
    })
  })

  it('marks the button that opens the project information as where the panel gives the focus back (WCAG 2.4.3)', async () => {
    const dataAdapter = { fetchEnrichedProject: jest.fn().mockResolvedValue(PROJECT) }
    render(
      <ProjectCard
        dataAdapter={dataAdapter as any}
        projectSiteId='site-1'
        spfxContext={spfxContext}
      />
    )
    // Fluent's drawer gives the focus back only to an element marked as its restore target.
    const open = await screen.findByRole('button', { name: strings.ProjectInformationPanelButton })
    expect(open.getAttribute('data-tabster')).toContain('"restorer"')
  })

  it('shows nothing of the card until the project is there', () => {
    const dataAdapter = { fetchEnrichedProject: jest.fn(() => new Promise(() => undefined)) }
    render(
      <ProjectCard
        dataAdapter={dataAdapter as any}
        projectSiteId='site-1'
        spfxContext={spfxContext}
      />
    )
    expect(screen.queryByRole('link')).toBeNull()
  })
})
