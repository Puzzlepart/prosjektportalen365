// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The base web part reads DEBUG while it initialises. The hub's
// data adapter configures itself and reads nothing more; the component the web part renders
// (tested on its own) records its props.
;(globalThis as any).DEBUG = false
const HUB = 'https://contoso.sharepoint.com/sites/pp365'
const hub = { adapter: { getAggregatedListConfig: jest.fn() } }
jest.mock('../../data', () => ({
  __esModule: true,
  ...jest.requireActual('../../data'),
  DataAdapter: jest.fn(() => ({ configure: () => Promise.resolve(hub.adapter) }))
}))
const rendered: { props?: any } = {}
jest.mock('components/IdeaModule', () => ({
  IdeaModule: (props: any) => {
    rendered.props = props
    return null
  }
}))

import { act } from '@testing-library/react'
import {
  clearTestTelemetry,
  countedTelemetry,
  spfxTestContext
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import IdeaModuleWebPart from '.'

/**
 * The web part on the hub, in edit mode, initialised.
 *
 * @param context Parts of the context that differ: the page as usage statistics read it
 */
async function webPartOnHub(context: Record<string, any> = {}) {
  const webPart: any = new IdeaModuleWebPart()
  webPart.context = {
    pageContext: {
      web: { absoluteUrl: HUB, serverRelativeUrl: '/sites/pp365', title: 'Portefølje' },
      site: { id: { toString: () => 'site-1' } },
      legacyPageContext: { isSiteAdmin: true, userId: 7 }
    },
    statusRenderer: { clearLoadingIndicator: jest.fn() },
    propertyPane: { refresh: jest.fn() },
    ...context
  }
  webPart.manifest = { id: 'manifest-1' }
  webPart.properties = { ideaConfigurationList: 'Idékonfigurasjon', showFilters: false }
  webPart.domElement = document.body.appendChild(document.createElement('div'))
  webPart.displayMode = 2
  await webPart.onInit()
  return webPart
}

/** The fields of the web part's property pane, by their target property. */
function propertyPaneFields(webPart: any) {
  const fields: Record<string, any> = {}
  for (const page of webPart.getPropertyPaneConfiguration().pages) {
    for (const group of page.groups) {
      for (const field of group.groupFields) fields[field.targetProperty] = field.properties
    }
  }
  return fields
}

beforeEach(() => {
  rendered.props = undefined
})

describe('IdeaModuleWebPart', () => {
  it('renders the module with its properties and the site, reading no search configuration', async () => {
    const webPart = await webPartOnHub()
    act(() => {
      webPart.render()
    })
    expect(rendered.props).toMatchObject({
      ideaConfigurationList: 'Idékonfigurasjon',
      showFilters: false,
      manifestId: 'manifest-1',
      webAbsoluteUrl: HUB,
      isSiteAdmin: true,
      displayMode: 2
    })
    expect(hub.adapter.getAggregatedListConfig).not.toHaveBeenCalled()
  })

  it('offers the configuration list and the overview’s commands in its property pane', async () => {
    const webPart = await webPartOnHub()
    expect(Object.keys(propertyPaneFields(webPart))).toEqual([
      'ideaConfigurationList',
      'hiddenRegFields',
      'hiddenProcFields',
      'showFilters',
      'showExcelExportButton'
    ])
  })

  it('counts the module loaded once, and no error', async () => {
    clearTestTelemetry()
    const webPart = await webPartOnHub(spfxTestContext({ alias: 'IdeaModuleWebPart' }))
    act(() => {
      webPart.render()
    })
    act(() => {
      webPart.render()
    })
    expect(countedTelemetry()).toEqual({
      usage: { 'IdeaModuleWebPart loaded': 1 },
      errors: {},
      timings: { 'IdeaModuleWebPart init': 1 }
    })
  })
})
