import strings from 'PortfolioWebPartsStrings'
import { useAddColumn } from './useAddColumn'

/**
 * The add column: hidden unless the list asks for it, and recognised by its key. Its menu is the
 * shared column menu's (`ListGridColumnMenu`), tested there.
 */
describe('useAddColumn', () => {
  it('is hidden when the list does not enable it', () => {
    expect(useAddColumn(false).addColumn.data.isHidden).toBe(true)
    expect(useAddColumn(true).addColumn.data.isHidden).toBe(false)
    expect(useAddColumn().addColumn.name).toBe(strings.ToggleColumnFormPanelLabel)
  })

  it('recognises its own column by key', () => {
    const { addColumn, isAddColumn } = useAddColumn(true, 'MY_KEY')
    expect(addColumn.key).toBe('MY_KEY')
    expect(isAddColumn({ key: 'MY_KEY' } as any)).toBe(true)
    expect(isAddColumn({ key: 'Title' } as any)).toBe(false)
  })
})
