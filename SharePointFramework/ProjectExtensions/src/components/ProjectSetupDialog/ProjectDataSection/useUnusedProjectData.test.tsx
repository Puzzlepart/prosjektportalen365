// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted.
const adapter = { getMappedProjectFieldNames: jest.fn(), portalDataService: { web: 'hub' } }
jest.mock('data', () => ({ SPDataAdapter: adapter }))
const templates = { getTemplateParameters: jest.fn() }
jest.mock('../../../extensions/projectSetup/packageTemplate', () => ({
  getTemplateParameters: (...args: any[]) => templates.getTemplateParameters(...args)
}))

import { act, renderHook, waitFor } from '@testing-library/react'
import { NO_TEMPLATE_ID } from '../../../extensions/projectSetup/constants'
import { useUnusedProjectData } from './useUnusedProjectData'

/**
 * What of the project's data the setup leaves out with the template chosen: the filled-in fields
 * the template's content type does not have.
 */
const field = (internalName: string, displayName: string, isEmpty = false): any => ({
  internalName,
  displayName,
  type: 'Text',
  isEmpty,
  isVisible: () => true
})

const DATA: any = {
  fields: [
    field('GtProjectNumber', 'Prosjektnummer'),
    field('GtGainsResponsible', 'Nytteeier'),
    field('GtBudgetTotal', 'Totalbudsjett'),
    field('GtArchiveReference', 'Arkivreferanse', true)
  ]
}

const template = (id: number, text: string, extra: Record<string, any> = {}): any => ({
  id,
  text,
  ...extra
})
const STANDARD = template(1, 'Standardmal')
const ROAD = template(2, 'Veiprosjekt')
const CLOUD = template(3, 'Skymal', { isCloudTemplate: true })

/** The fields each content type has. */
const FIELDS: Record<string, string[] | undefined> = {
  standard: ['Title', 'GtProjectNumber', 'GtGainsResponsible', 'GtBudgetTotal'],
  road: ['Title', 'GtProjectNumber'],
  cloud: ['Title', 'GtProjectNumber', 'GtGainsResponsible']
}

function renderUnused(state: Record<string, any>, data: any = DATA) {
  return renderHook(({ state: s, data: d }) => useUnusedProjectData(s as any, d), {
    initialProps: { state, data }
  })
}

const settled = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)))

beforeEach(() => {
  adapter.getMappedProjectFieldNames
    .mockReset()
    .mockImplementation((contentTypeId: string) => Promise.resolve(FIELDS[contentTypeId]))
  templates.getTemplateParameters.mockReset().mockImplementation((chosen: any) =>
    Promise.resolve({
      ProjectContentTypeId: { 1: 'standard', 2: 'road', 3: 'cloud' }[chosen.id as number],
      CustomSiteFields: 'Egne kolonner'
    })
  )
})

describe('useUnusedProjectData', () => {
  it("names the filled-in fields the template's content type lacks, not the empty ones", async () => {
    const { result } = renderUnused({ selectedTemplate: ROAD })
    expect(result.current).toBeUndefined()
    await waitFor(() => expect(result.current).toBeDefined())
    expect(result.current).toEqual({
      isAll: false,
      fieldNames: ['Nytteeier', 'Totalbudsjett'],
      templateName: 'Veiprosjekt'
    })
    expect(adapter.getMappedProjectFieldNames).toHaveBeenCalledWith('road', 'Egne kolonner')
  })

  it('says nothing when the template has every field that is filled in', async () => {
    const { result } = renderUnused({ selectedTemplate: STANDARD })
    await settled()
    expect(adapter.getMappedProjectFieldNames).toHaveBeenCalled()
    expect(result.current).toBeUndefined()
  })

  it('follows the template, and reads each one once', async () => {
    const { result, rerender } = renderUnused({ selectedTemplate: ROAD })
    await waitFor(() => expect(result.current).toBeDefined())
    rerender({ state: { selectedTemplate: STANDARD }, data: DATA })
    // Not the last template's answer while this one is read.
    expect(result.current).toBeUndefined()
    await settled()
    expect(result.current).toBeUndefined()
    rerender({ state: { selectedTemplate: ROAD }, data: DATA })
    await waitFor(() => expect(result.current?.templateName).toBe('Veiprosjekt'))
    expect(templates.getTemplateParameters).toHaveBeenCalledTimes(2)
  })

  it('follows the data as they are edited', async () => {
    const { result, rerender } = renderUnused({ selectedTemplate: ROAD })
    await waitFor(() => expect(result.current?.fieldNames).toHaveLength(2))
    rerender({
      state: { selectedTemplate: ROAD },
      data: { fields: [DATA.fields[0], field('GtBudgetTotal', 'Totalbudsjett')] }
    })
    expect(result.current.fieldNames).toEqual(['Totalbudsjett'])
  })

  it('says that none of the data are used without a template, and reads nothing to know it', async () => {
    const { result } = renderUnused({ selectedTemplate: template(NO_TEMPLATE_ID, 'Ingen mal') })
    await settled()
    expect(result.current).toEqual({ isAll: true, fieldNames: [], templateName: 'Ingen mal' })
    expect(templates.getTemplateParameters).not.toHaveBeenCalled()
  })

  it("waits for a cloud template's package, whose content type it goes by", async () => {
    const { result, rerender } = renderUnused({ selectedTemplate: CLOUD })
    await settled()
    expect(templates.getTemplateParameters).not.toHaveBeenCalled()
    const cloudPackage = { manifest: {} }
    rerender({
      state: {
        selectedTemplate: CLOUD,
        resolvedCloudTemplate: { templateId: 3, package: cloudPackage }
      },
      data: DATA
    })
    await waitFor(() => expect(result.current?.fieldNames).toEqual(['Totalbudsjett']))
    expect(templates.getTemplateParameters.mock.calls[0][1].cloudPackage).toBe(cloudPackage)
  })

  it('says nothing it does not know: before the row is read, or when the template cannot be', async () => {
    const waiting = renderUnused({ selectedTemplate: ROAD }, null)
    await settled()
    expect(waiting.result.current).toBeUndefined()
    expect(templates.getTemplateParameters).not.toHaveBeenCalled()

    templates.getTemplateParameters.mockRejectedValueOnce(new Error('403'))
    const failed = renderUnused({ selectedTemplate: ROAD })
    await settled()
    expect(failed.result.current).toBeUndefined()

    adapter.getMappedProjectFieldNames.mockResolvedValueOnce(undefined)
    const unread = renderUnused({ selectedTemplate: ROAD })
    await settled()
    expect(unread.result.current).toBeUndefined()
  })
})
