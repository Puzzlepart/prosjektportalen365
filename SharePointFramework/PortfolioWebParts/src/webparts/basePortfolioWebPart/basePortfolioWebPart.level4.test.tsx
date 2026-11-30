// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The base web part reads DEBUG while it initialises. The data
// adapter is `adapter`, with the hub's portal. Level 4 is on in the contract, as it will be once
// the legal checks are signed.
;(globalThis as any).DEBUG = false
const adapter = { portalDataService: undefined as any }
const configure = jest.fn((..._args: unknown[]) => Promise.resolve(adapter))
jest.mock('../../data', () => ({
  __esModule: true,
  ...jest.requireActual('../../data'),
  DataAdapter: jest.fn(() => ({ configure }))
}))
jest.mock('pp365-shared-library/lib/telemetry/contract', () => ({
  ...jest.requireActual('pp365-shared-library/lib/telemetry/contract'),
  TELEMETRY_DIAGNOSTICS_ENABLED: true
}))

import { act, screen } from '@testing-library/react'
import {
  clearTestTelemetry,
  hubPortal,
  settingsMap,
  settle,
  spfxTestContext,
  telemetryStore
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import { FC } from 'react'
import { BasePortfolioWebPart } from './index'

/**
 * A portfolio web part that fails to render, at level 4 of usage statistics
 * (`docs/plans/usage-logging-level-4.md`): the failure's report carries the error and React's
 * component stack, and the page shows the report's reference.
 */
const FailingList: FC = () => {
  throw new Error('Kunne ikke lese prosjektene')
}

class TestWebPart extends BasePortfolioWebPart<any> {
  public render(): void {
    this.renderComponent(FailingList)
  }
}

let webPart: any

afterEach(() => {
  act(() => {
    webPart?.onDispose()
    webPart?.domElement.remove()
  })
  webPart = undefined
})

describe('BasePortfolioWebPart at level 4 of usage statistics', () => {
  it("sends a render failure with React's component stack, and shows its report's reference", async () => {
    clearTestTelemetry()
    adapter.portalDataService = hubPortal(settingsMap('4'))
    webPart = new TestWebPart()
    webPart.context = {
      ...spfxTestContext({ alias: 'LatestProjectsWebPart' }),
      statusRenderer: { clearLoadingIndicator: jest.fn() }
    }
    webPart.manifest = { id: 'manifest-1' }
    webPart.properties = { title: 'Siste prosjekter' }
    webPart.domElement = document.body.appendChild(document.createElement('div'))
    await webPart.onInit()
    await settle()

    // React logs the error it is given.
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      act(() => {
        webPart.render()
      })
    } finally {
      consoleError.mockRestore()
    }

    const records = telemetryStore().reports
    const [fingerprint] = Object.keys(records)
    const { report } = records[fingerprint]
    expect(report).toEqual(
      expect.objectContaining({ c: 'LatestProjectsWebPart', code: 'render_failed', n: 1 })
    )
    expect(report.error.message).toBe('Kunne ikke lese prosjektene')
    expect(report.error.componentStack).toContain('FailingList')
    const code = report.id.slice(0, 8).toUpperCase()
    expect(screen.getByRole('alert')).toHaveTextContent(
      `Referanse: ${code.slice(0, 4)}-${code.slice(4)}`
    )
  })
})
