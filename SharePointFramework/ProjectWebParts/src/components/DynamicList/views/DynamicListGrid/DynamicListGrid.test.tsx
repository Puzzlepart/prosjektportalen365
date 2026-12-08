import { fireEvent, render, screen } from '@testing-library/react'
import { format, IListColumn } from 'pp365-shared-library'
import strings from 'ProjectWebPartsStrings'
import * as React from 'react'
import { DynamicListContext } from '../../context'
import { DynamicListGrid } from './DynamicListGrid'
import { IDynamicListGridProps } from './types'

/**
 * The texts of the shared library, which names the table's checks. Its string module has no
 * typings in this solution.
 */
const libraryStrings = jest.requireActual('SharedLibraryStrings')

/**
 * The dynamic list's rows on the shared table: the selection kept as indexes into the list's rows,
 * which the toolbar's actions read, also under a search; a library's folders first, a file opened
 * by its own link and a folder in the list; the table named by the list; and the messages without
 * rows or columns. The whole web part, with its header menu and focus, is `DynamicList.test.tsx`.
 */
const NAME_COLUMN = { key: 'FileLeafRef', fieldName: 'FileLeafRef', name: 'Navn', minWidth: 100 }
const TITLE_COLUMN = { key: 'Title', fieldName: 'Title', name: 'Tittel', minWidth: 100 }

const LIST_ITEMS = [
  { Id: 1, Title: 'Alfa' },
  { Id: 2, Title: 'Bravo' },
  { Id: 3, Title: 'Charlie' }
]

const LIBRARY_ITEMS = [
  { Id: 4, FileLeafRef: 'b.docx', FSObjType: 0, FileRef: '/sites/alfa/Dokumenter/b.docx' },
  { Id: 5, FileLeafRef: 'Arkiv', FSObjType: 1 },
  { Id: 6, FileLeafRef: 'a.docx', FSObjType: 0, FileRef: '/sites/alfa/Dokumenter/a.docx' }
]

function grid(
  props: Partial<IDynamicListGridProps>,
  state: Record<string, any> = {},
  listTitle = 'Risikoer'
) {
  const setState = jest.fn()
  const listItems = props.items ?? LIST_ITEMS
  render(
    <DynamicListContext.Provider
      value={
        {
          props: {},
          state: {
            data: { listItems, listTitle },
            selectedItems: [],
            searchTerm: '',
            activeFilters: {},
            ...state
          },
          setState
        } as any
      }
    >
      <DynamicListGrid
        columns={[TITLE_COLUMN] as IListColumn[]}
        items={listItems}
        onFirstColumnClick={jest.fn()}
        {...props}
      />
    </DynamicListContext.Provider>
  )
  return setState
}

const check = (name: string) =>
  screen.getByRole('checkbox', {
    name: format(libraryStrings.ListSelectNamedRowLabel, name)
  }) as HTMLInputElement

describe('DynamicListGrid', () => {
  it("keeps the selection as indexes into the list's rows, also under a search", () => {
    // A search leaves Charlie and Alfa: the third and the first of the list's rows.
    const setState = grid(
      { items: [LIST_ITEMS[2], LIST_ITEMS[0]] },
      { data: { listItems: LIST_ITEMS }, selectedItems: [2] }
    )
    expect(check('Charlie').checked).toBe(true)
    expect(check('Alfa').checked).toBe(false)
    fireEvent.click(check('Alfa'))
    // In the table's order: Alfa, then Charlie.
    expect(setState).toHaveBeenLastCalledWith({ selectedItems: [0, 2] })
  })

  it("puts a library's folders first, opens a file by its own link and a folder in the list", () => {
    const onFirstColumnClick = jest.fn()
    grid({
      items: LIBRARY_ITEMS,
      columns: [NAME_COLUMN] as IListColumn[],
      isDocumentLibrary: true,
      onFirstColumnClick
    })
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows.map((row) => row.textContent)).toEqual(['Arkiv', 'a.docx', 'b.docx'])
    // The rows are named by their file names, and a file's name is a link to the file.
    expect(check('a.docx')).toBeInTheDocument()
    const file = screen.getByRole('link', { name: 'a.docx' })
    expect(file).toHaveAttribute('href', '/sites/alfa/Dokumenter/a.docx')
    expect(file).toHaveAttribute('target', '_blank')
    fireEvent.click(screen.getByRole('button', { name: 'Arkiv' }))
    expect(onFirstColumnClick).toHaveBeenCalledWith(LIBRARY_ITEMS[1])
  })

  it("names the table by the list's title, sorted by its first column", () => {
    grid({ items: [LIST_ITEMS[1], LIST_ITEMS[0]] })
    expect(screen.getByRole('grid', { name: 'Risikoer' })).toBeInTheDocument()
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows.map((row) => row.textContent)).toEqual(['Alfa', 'Bravo'])
  })

  it('says so when there are no rows, or no columns', () => {
    grid({ items: [], emptyMessage: 'Ingen risikoer' })
    expect(screen.getByText('Ingen risikoer')).toBeInTheDocument()
    expect(screen.queryByRole('grid')).toBeNull()
  })

  it('says so when the view shows no columns', () => {
    grid({ columns: [] })
    expect(screen.getByText(strings.DynamicList.NoColumnsToShow)).toBeInTheDocument()
  })
})
