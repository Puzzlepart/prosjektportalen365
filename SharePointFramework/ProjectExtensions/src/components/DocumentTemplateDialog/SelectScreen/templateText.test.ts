import { templateCompareFor, templateText, templateType } from './templateText'

/**
 * A template's type as the type column, the filter and the groups read it, and the columns that
 * sort by their own order: «Endret» by time, the type by its name.
 */
describe('templateText', () => {
  const template = (name: string, extra: Record<string, any> = {}) =>
    ({
      name,
      fileExtension: name.includes('.') ? name.split('.').pop() : name,
      isFolder: false,
      modifiedTime: 0,
      ...extra
    }) as any

  it('names a folder, the program a file opens in, or its extension', () => {
    expect(templateType(template('Rapporter', { isFolder: true }))).toBe('Mappe')
    expect(templateType(template('Plan.docx'))).toBe('Word-dokument')
    expect(templateType(template('Budsjett.XLSX'))).toBe('Excel-arbeidsbok')
    expect(templateType(template('Start.pptx'))).toBe('PowerPoint-presentasjon')
    expect(templateType(template('Avtale.pdf'))).toBe('PDF-dokument')
    expect(templateType(template('README.md'))).toBe('MD-fil')
    expect(templateType(template('LISENS'))).toBe('')
  })

  it('reads the type column as the type, another column as its field', () => {
    const plan = template('Plan.docx', { phase: 'Konsept' })
    expect(templateText(plan, { key: 't', fieldName: 'fileType' } as any)).toBe('Word-dokument')
    expect(templateText(plan, { key: 'p', fieldName: 'phase' } as any)).toBe('Konsept')
  })

  it('sorts «Endret» by time and the type by its name, and leaves the rest to the shared sort', () => {
    const old = template('B.docx', { modifiedTime: 1 })
    const recent = template('A.pdf', { modifiedTime: 2 })
    const byTime = templateCompareFor({ key: 'm', fieldName: 'modified' } as any)
    expect([recent, old].sort(byTime)).toEqual([old, recent])
    const byType = templateCompareFor({ key: 't', fieldName: 'fileType' } as any)
    expect([old, recent].sort(byType)).toEqual([recent, old])
    expect(templateCompareFor({ key: 'n', fieldName: 'name' } as any)).toBeUndefined()
  })
})
