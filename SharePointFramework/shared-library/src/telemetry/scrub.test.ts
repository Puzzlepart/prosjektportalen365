import { scrubTelemetryText } from './scrub'
import { readTelemetryFixture, scrubByContract } from './__fixtures__/reportFixtures'

/** The scrub's golden cases, which Assist runs against its copy of the rules too. */
const scrubCases = readTelemetryFixture<Array<{ name: string; input: string; output: string }>>(
  'diagnostics-scrub-cases.json'
)

/**
 * A text of a report is scrubbed by the contract's rules and cut to its length (level 4), so that
 * Assist, which scrubs it again, finds nothing left to change.
 */
describe('scrubTelemetryText', () => {
  it.each(scrubCases.map((scrubCase) => [scrubCase.name, scrubCase]))(
    'scrubs %s as the contract does',
    (_name, scrubCase) => {
      expect(scrubTelemetryText(scrubCase.input, 10000)).toBe(scrubCase.output)
    }
  )

  it('leaves a text within its length as the scrub leaves it', () => {
    expect(scrubTelemetryText('Kunne ikke lagre.', 17)).toBe('Kunne ikke lagre.')
  })

  it('cuts a longer text with «…», within its length', () => {
    const text = new Array(101).join('ord ')
    const cut = scrubTelemetryText(text, 50)
    expect(cut.length).toBeLessThanOrEqual(50)
    expect(cut.endsWith('…')).toBe(true)
    expect(text.indexOf(cut.slice(0, -1))).toBe(0)
  })

  it('gives a text the scrub leaves alone, wherever the cut falls', () => {
    const text =
      'Request to https://contoso.sharepoint.com/sites/x/_api/web?$select=Id,Title&$top=5 ' +
      'failed for ola.nordmann@contoso.no with password=hemmelig and Cookie: FedAuth=abc'
    const scrubbed = scrubByContract(text)
    for (let length = 1; length <= scrubbed.length + 1; length++) {
      const result = scrubTelemetryText(text, length)
      expect({ length, size: result.length <= length }).toEqual({ length, size: true })
      expect(scrubByContract(result)).toBe(result)
    }
  })
})
