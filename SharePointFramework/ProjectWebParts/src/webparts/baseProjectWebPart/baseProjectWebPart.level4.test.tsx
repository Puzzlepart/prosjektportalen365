// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The base web part reads DEBUG while it loads. The data adapter
// is `adapter`, with the hub's portal and the settings it has read. Level 4 is on in the
// contract, as it will be once the legal checks are signed.
;(globalThis as any).DEBUG = false
const adapter = {
  configure: jest.fn(() => Promise.resolve()),
  portalDataService: undefined as any,
  globalSettings: new Map<string, string>(),
  getSiteType: jest.fn(() => Promise.resolve('project'))
}
jest.mock('../../data', () => ({ __esModule: true, default: adapter }))
jest.mock('pp365-shared-library/lib/telemetry/contract', () => ({
  ...jest.requireActual('pp365-shared-library/lib/telemetry/contract'),
  TELEMETRY_DIAGNOSTICS_ENABLED: true
}))

import { act, screen } from '@testing-library/react'
import {
  clearTestTelemetry,
  HUB_SITE_ID,
  hubPortal,
  PROJECT_SITE_ID,
  settingsMap,
  telemetryStore,
  TENANT_ID
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import { FC } from 'react'
import { BaseProjectWebPart } from './index'

/**
 * A project web part that fails to render, at level 4 of usage statistics
 * (`docs/plans/usage-logging-level-4.md`): the failure's report carries the error and React's
 * component stack, and the page shows the report's reference.
 */
const FailingStatus: FC = () => {
  throw new Error('Kunne ikke lese statusrapporten')
}

class TestWebPart extends BaseProjectWebPart<any> {
  public render(): void {
    this.renderComponent(FailingStatus)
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

describe('BaseProjectWebPart at level 4 of usage statistics', () => {
  it("sends a render failure with React's component stack, and shows its report's reference", async () => {
    clearTestTelemetry()
    adapter.portalDataService = hubPortal()
    adapter.globalSettings = settingsMap('4')
    webPart = new TestWebPart()
    webPart.context = {
      pageContext: {
        site: { id: { toString: () => PROJECT_SITE_ID } },
        web: {
          absoluteUrl: 'https://contoso.sharepoint.com/sites/frisbee',
          serverRelativeUrl: '/sites/frisbee',
          title: 'Frisbeegolfbane'
        },
        legacyPageContext: {
          aadTenantId: TENANT_ID,
          siteId: `{${PROJECT_SITE_ID}}`,
          hubSiteId: HUB_SITE_ID
        }
      },
      manifest: { alias: 'ProjectStatusWebPart', version: '1.16.0' },
      statusRenderer: { clearLoadingIndicator: jest.fn() }
    }
    webPart.properties = { title: 'Prosjektstatus' }
    webPart.domElement = document.body.appendChild(document.createElement('div'))
    await webPart.onInit()

    // React and the fallback both log the error they are given.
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
      expect.objectContaining({ c: 'ProjectStatusWebPart', code: 'render_failed', n: 1 })
    )
    expect(report.error.message).toBe('Kunne ikke lese statusrapporten')
    expect(report.error.componentStack).toContain('FailingStatus')
    const code = report.id.slice(0, 8).toUpperCase()
    expect(screen.getByRole('alert')).toHaveTextContent(
      `Referanse: ${code.slice(0, 4)}-${code.slice(4)}`
    )
  })
})
