// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. `adapter` stands in for the data adapter, its portal data
// service set by each test.
const adapter: { portalDataService?: any } = {}
jest.mock('../../../data', () => ({ __esModule: true, default: adapter }))
jest.mock('./useEditStatusPanelSubmit', () => ({ useEditStatusPanelSubmit: () => ({}) }))

import { render } from '@testing-library/react'
import * as React from 'react'
import { ProjectStatusContext } from '../context'
import { getReportWeb, useEditStatusPanel } from './useEditStatusPanel'

// Where the status panel looks up people and terms. A shielded project keeps its reports on its
// own site, so the panel looks them up there: on the hub, a term is not taken and a person gets
// the ID the hub has for them, which on the project site is someone else or no one.

/** Stand-ins for the hub's web and the project site's, told apart by identity. */
const HUB_WEB = { title: 'hub' } as any
const PROJECT_WEB = { title: 'project site' } as any

/**
 * A stand-in for the portal data service. Like the real one it has the hub's web as `web`, and
 * `getProjectDataWeb` throws while it is unresolved whether the project is shielded.
 */
function portal(shieldedProjectState: 'none' | 'shielded' | 'unresolved') {
  return {
    shieldedProjectState,
    web: HUB_WEB,
    getProjectDataWeb: jest.fn(() => {
      if (shieldedProjectState === 'unresolved') throw new Error('Unresolved')
      return shieldedProjectState === 'shielded' ? PROJECT_WEB : HUB_WEB
    })
  }
}

/** Renders the hook on a status page whose report list is the project's own, and returns it. */
function renderPanelHook() {
  const result: { current?: ReturnType<typeof useEditStatusPanel> } = {}
  const Probe: React.FC = () => {
    result.current = useEditStatusPanel()
    return null
  }
  const state = { data: { reportListId: 'local-report-list' } }
  render(
    <ProjectStatusContext.Provider value={{ props: {}, state, dispatch: jest.fn() } as any}>
      <Probe />
    </ProjectStatusContext.Provider>
  )
  return result.current
}

describe('getReportWeb', () => {
  it('is the project site for a shielded project', () => {
    expect(getReportWeb(portal('shielded'))).toBe(PROJECT_WEB)
  })

  it('is the hub for a project that is not shielded', () => {
    expect(getReportWeb(portal('none'))).toBe(HUB_WEB)
  })

  it('is nothing while it is unresolved whether the project is shielded, and does not throw', () => {
    const unresolved = portal('unresolved')
    expect(getReportWeb(unresolved)).toBeUndefined()
    expect(unresolved.getProjectDataWeb).not.toHaveBeenCalled()
  })

  it('is nothing without a portal data service', () => {
    expect(getReportWeb(undefined)).toBeUndefined()
  })
})

describe('useEditStatusPanel', () => {
  it('gives the panel the shielded project’s own site with its report list, not the hub', () => {
    adapter.portalDataService = portal('shielded')
    const { targetWeb, reportListId } = renderPanelHook()
    expect(targetWeb).toBe(PROJECT_WEB)
    expect(reportListId).toBe('local-report-list')
  })

  it('gives the panel the hub for a project that is not shielded', () => {
    adapter.portalDataService = portal('none')
    expect(renderPanelHook().targetWeb).toBe(HUB_WEB)
  })
})
