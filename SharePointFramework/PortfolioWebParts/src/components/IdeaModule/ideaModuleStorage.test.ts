import { readChoices, writeChoices } from './ideaModuleStorage'

const HUB = 'https://contoso.sharepoint.com/sites/PP365'

afterEach(() => {
  window.localStorage.clear()
  jest.restoreAllMocks()
})

describe('the choices kept on this device', () => {
  it('are kept per hub, the hub named in any case, and merged with those kept before', () => {
    expect(readChoices(HUB)).toEqual({})
    writeChoices(HUB, { processId: 2 })
    expect(writeChoices(HUB.toLowerCase(), { openInOverview: true })).toEqual({
      processId: 2,
      openInOverview: true
    })
    expect(readChoices(HUB)).toEqual({ processId: 2, openInOverview: true })
    expect(readChoices('https://contoso.sharepoint.com/sites/annen')).toEqual({})
  })

  it('forget a process once it is cleared', () => {
    writeChoices(HUB, { processId: 2, openInOverview: true })
    writeChoices(HUB, { processId: undefined })
    expect(readChoices(HUB)).toEqual({ openInOverview: true })
  })

  it('are nothing when the browser keeps something that is not ours', () => {
    window.localStorage.setItem(`pp_ideaModule_${HUB.toLowerCase()}`, '{ikke json')
    expect(readChoices(HUB)).toEqual({})
    window.localStorage.setItem(`pp_ideaModule_${HUB.toLowerCase()}`, '"tekst"')
    expect(readChoices(HUB)).toEqual({})
  })

  it('hold until the page is left when the browser keeps nothing', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    expect(writeChoices(HUB, { openInOverview: true })).toEqual({ openInOverview: true })
    expect(readChoices(HUB)).toEqual({})
  })
})
