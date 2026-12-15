import { render, waitFor } from '@testing-library/react'
import { TelemetryProvider } from 'pp365-shared-library/lib/telemetry'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import * as React from 'react'
import { useProjectListDataFetch } from './useProjectListDataFetch'

/**
 * Render the fetch hook with an adapter stand-in and record partial state updates.
 */
function fetchWith(dataAdapter: Record<string, any>, props: Record<string, any> = {}) {
  const setState = jest.fn()
  /** Run the fetch effect with the supplied adapter and state-update recorder. */
  const Probe: React.FC = () => {
    useProjectListDataFetch({ dataAdapter, ...props } as any, setState)
    return null
  }
  render(
    <TelemetryProvider component='ProjectListWebPart'>
      <Probe />
    </TelemetryProvider>
  )
  return setState
}

beforeEach(() => startTestTelemetry())

describe('useProjectListDataFetch', () => {
  it('hands over the projects and the membership, and counts nothing', async () => {
    const setState = fetchWith({
      fetchEnrichedProjects: () => Promise.resolve([{ title: 'Alfa' }]),
      isUserInGroup: () => Promise.resolve(true)
    })
    await waitFor(() => expect(setState).toHaveBeenCalled())
    expect(setState).toHaveBeenCalledWith({
      projects: [{ title: 'Alfa' }],
      isDataLoaded: true,
      isUserInPortfolioManagerGroup: true
    })
    expect(countedTelemetry()).toEqual({ usage: {}, errors: {}, timings: {} })
  })

  it("hands over the sites that await the setup when they arrive, looked up with the web part's age limit", async () => {
    const fetchProjectsAwaitingSetup = jest.fn(() =>
      Promise.resolve({ projects: [{ title: 'Nytt' }], membershipStale: false })
    )
    const setState = jest.fn()
    const Probe: React.FC = () => {
      useProjectListDataFetch(
        {
          awaitingSetupMaxAgeDays: 60,
          primaryField: 'GtProjectTypeText',
          dataAdapter: {
            fetchEnrichedProjects: () => Promise.resolve([]),
            isUserInGroup: () => Promise.resolve(false),
            fetchProjectsAwaitingSetup
          }
        } as any,
        setState
      )
      return null
    }
    render(
      <TelemetryProvider component='ProjectListWebPart'>
        <Probe />
      </TelemetryProvider>
    )
    await waitFor(() =>
      expect(setState).toHaveBeenCalledWith({ awaitingSetup: [{ title: 'Nytt' }] })
    )
    expect(fetchProjectsAwaitingSetup).toHaveBeenCalledWith(
      60,
      expect.objectContaining({ primaryField: 'GtProjectTypeText' })
    )
  })

  it('does not look for sites that await the setup when the age limit is 0', async () => {
    const fetchProjectsAwaitingSetup = jest.fn(() =>
      Promise.resolve({ projects: [], membershipStale: false })
    )
    const setState = jest.fn()
    const Probe: React.FC = () => {
      useProjectListDataFetch(
        {
          awaitingSetupMaxAgeDays: 0,
          dataAdapter: {
            fetchEnrichedProjects: () => Promise.resolve([]),
            isUserInGroup: () => Promise.resolve(false),
            fetchProjectsAwaitingSetup
          }
        } as any,
        setState
      )
      return null
    }
    render(
      <TelemetryProvider component='ProjectListWebPart'>
        <Probe />
      </TelemetryProvider>
    )
    await waitFor(() => expect(setState).toHaveBeenCalled())
    expect(fetchProjectsAwaitingSetup).not.toHaveBeenCalled()
  })

  it('fetches the projects once more, after the first fetch, when the cached memberships lacked a new project', async () => {
    const fetchEnrichedProjects = jest
      .fn()
      .mockResolvedValueOnce([{ title: 'Alfa' }])
      .mockResolvedValueOnce([{ title: 'Alfa' }, { title: 'Nytt' }])
    const setState = jest.fn()
    const Probe: React.FC = () => {
      useProjectListDataFetch(
        {
          awaitingSetupMaxAgeDays: 60,
          dataAdapter: {
            fetchEnrichedProjects,
            isUserInGroup: () => Promise.resolve(false),
            fetchProjectsAwaitingSetup: () =>
              Promise.resolve({ projects: [], membershipStale: true })
          }
        } as any,
        setState
      )
      return null
    }
    render(
      <TelemetryProvider component='ProjectListWebPart'>
        <Probe />
      </TelemetryProvider>
    )
    await waitFor(() => expect(setState).toHaveBeenCalledTimes(2))
    expect(setState).toHaveBeenLastCalledWith({
      projects: [{ title: 'Alfa' }, { title: 'Nytt' }]
    })
    expect(fetchEnrichedProjects).toHaveBeenCalledTimes(2)
  })

  it('fetches the projects once when the cached memberships are current', async () => {
    const fetchEnrichedProjects = jest.fn(() => Promise.resolve([{ title: 'Alfa' }]))
    const fetchProjectsAwaitingSetup = jest.fn(() =>
      Promise.resolve({ projects: [], membershipStale: false })
    )
    const setState = fetchWith(
      {
        fetchEnrichedProjects,
        isUserInGroup: () => Promise.resolve(false),
        fetchProjectsAwaitingSetup
      },
      { awaitingSetupMaxAgeDays: 60 }
    )
    await waitFor(() => expect(setState).toHaveBeenCalled())
    await waitFor(() => expect(fetchProjectsAwaitingSetup).toHaveBeenCalled())
    expect(fetchEnrichedProjects).toHaveBeenCalledTimes(1)
    expect(setState).toHaveBeenCalledTimes(1)
  })

  it('hands over the error, with no projects, when the fetch fails, and counts it once by its code', async () => {
    const setState = fetchWith({
      fetchEnrichedProjects: () =>
        Promise.reject(Object.assign(new Error('Søket svarte ikke'), { status: 429 })),
      isUserInGroup: () => Promise.resolve(false)
    })
    await waitFor(() => expect(setState).toHaveBeenCalled())
    expect(setState).toHaveBeenCalledWith({
      projects: [],
      isDataLoaded: true,
      error: 'Søket svarte ikke'
    })
    expect(countedTelemetry()).toEqual({
      usage: {},
      errors: { 'ProjectListWebPart throttled 429': 1 },
      timings: {}
    })
    expect(JSON.stringify(countedTelemetry())).not.toContain('Søket')
  })
})
