// An open Fluent menu is positioned against its target, slow under jsdom: the column menu is its
// own items as buttons (the harness's stand-in). Before the imports: Jest does not hoist mocks.
jest.mock('pp365-shared-library', () =>
  jest.requireActual('pp365-jest-config/lib/columnMenuStandIn').withColumnMenuStandIn()
)

import { render, screen, waitFor, within } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import userEvent from '@testing-library/user-event'
import * as React from 'react'
import * as strings from 'ProjectExtensionsStrings'
import { TemplateSelectorContext } from '../../../extensions/templateSelector/context'
import { DocumentTemplateDialogContext } from '../context'
import { SELECTION_CHANGED } from '../reducer'
import { SelectScreen } from './index'

const libraryStrings = jest.requireActual('SharedLibraryStrings')

/**
 * The screen reads only these fields off `TemplateItem`, so a stand-in keeps the test away from the
 * model's SharePoint dependencies.
 */
function template(name: string, overrides: Record<string, any> = {}) {
  return {
    id: name,
    name,
    title: name,
    description: '',
    phase: '',
    modified: '',
    serverRelativeUrl: `/sites/x/Maler/${name}`,
    parentFolderUrl: '/sites/x/Maler',
    level: 1,
    isFolder: false,
    fileExtension: name.split('.').pop(),
    modifiedTime: 0,
    getFileTypeIconOptions: () => ({ extension: 'docx' }),
    ...overrides
  }
}

function renderScreen(templates: any[]) {
  const dispatch = jest.fn()
  render(
    <TemplateSelectorContext.Provider
      value={{ templates, templateLibrary: { title: 'Maler', url: '/sites/x/Maler' } }}
    >
      <DocumentTemplateDialogContext.Provider value={{ state: { selected: [] } as any, dispatch }}>
        <SelectScreen />
      </DocumentTemplateDialogContext.Provider>
    </TemplateSelectorContext.Provider>
  )
  /** Reads the last selection action rather than grid implementation state. */
  const selectedNames = () => {
    const calls = dispatch.mock.calls.filter(([action]) => action.type === SELECTION_CHANGED.type)
    if (calls.length === 0) return []
    const payload = calls[calls.length - 1][0].payload
    return payload.selected.map((item: any) => item.name)
  }
  return { dispatch, selectedNames }
}

/**
 * The template names in the order the rows show them.
 */
const rowNames = (names: string[]) => {
  const rows = screen.getAllByRole('row').slice(1)
  return rows.map((row) => names.find((name) => row.textContent.includes(name)))
}

const setupUser = () => userEvent.setup({ pointerEventsCheck: 0 })

describe('SelectScreen', () => {
  it('explains what the screen is for', () => {
    renderScreen([template('Mal A.docx')])
    expect(
      screen.getByText(strings.DocumentTemplateDialogScreenSelectInfoTitle)
    ).toBeInTheDocument()
  })

  it('lists the top level with folders first, then templates, each sorted by name', () => {
    renderScreen([
      template('Mal B.docx'),
      template('Rapporter', { isFolder: true }),
      template('Mal A.docx'),
      template('Avtaler', { isFolder: true })
    ])
    expect(rowNames(['Avtaler', 'Rapporter', 'Mal A.docx', 'Mal B.docx'])).toEqual([
      'Avtaler',
      'Rapporter',
      'Mal A.docx',
      'Mal B.docx'
    ])
  })

  it('names its folder trail, and moves the focus to a folder opened and back to its link (WCAG 2.4.3, 2.4.6)', async () => {
    const user = setupUser()
    renderScreen([
      template('Rapporter', { isFolder: true, serverRelativeUrl: '/sites/x/Maler/Rapporter' }),
      template('Årsrapport.docx', { level: 2, parentFolderUrl: '/sites/x/Maler/Rapporter' })
    ])
    const trail = () => screen.getByRole('navigation', { name: strings.FolderNavigationLabel })
    await user.click(screen.getByRole('button', { name: 'Rapporter' }))
    await screen.findByText('Årsrapport.docx')
    expect(within(trail()).getByRole('button', { name: 'Rapporter' })).toHaveFocus()
    await user.click(within(trail()).getByRole('button', { name: 'Maler' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Rapporter' })).toHaveFocus())
  })

  it('breaks no rule axe can check', async () => {
    renderScreen([template('Rapporter', { isFolder: true }), template('Mal A.docx')])
    expect(await axeComponent(document.body)).toHaveNoViolations()
  })

  it('opens a folder and lists the templates in it', async () => {
    const user = setupUser()
    renderScreen([
      template('Rapporter', { isFolder: true, serverRelativeUrl: '/sites/x/Maler/Rapporter' }),
      template('Årsrapport.docx', { level: 2, parentFolderUrl: '/sites/x/Maler/Rapporter' })
    ])
    expect(screen.queryByText('Årsrapport.docx')).toBeNull()
    await user.click(screen.getByText('Rapporter'))
    expect(await screen.findByText('Årsrapport.docx')).toBeInTheDocument()
  })

  it("opens a folder on a double click on its row, as the list's way to take an item on", async () => {
    const user = setupUser()
    renderScreen([
      template('Rapporter', { isFolder: true, serverRelativeUrl: '/sites/x/Maler/Rapporter' }),
      template('Årsrapport.docx', { level: 2, parentFolderUrl: '/sites/x/Maler/Rapporter' })
    ])
    // Beside the folder's link, on its row.
    await user.dblClick(
      screen.getByRole('checkbox', { name: 'Velg Rapporter' }).closest('[role="row"]')
    )
    expect(await screen.findByText('Årsrapport.docx')).toBeInTheDocument()
  })

  it('searches the templates by what they show, the type included, with the filters on the type and the phase beside it (D78)', async () => {
    const user = setupUser()
    renderScreen([
      template('Mal A.docx', { phase: 'Konsept' }),
      template('Budsjett.xlsx'),
      template('Rapporter', { isFolder: true })
    ])
    expect(screen.getByRole('button', { name: strings.ShowHideFiltersLabel })).toBeInTheDocument()
    await user.type(
      screen.getByRole('searchbox', { name: strings.DocumentTemplateSearchPlaceholder }),
      'excel'
    )
    expect(rowNames(['Mal A.docx', 'Budsjett.xlsx', 'Rapporter'])).toEqual(['Budsjett.xlsx'])
  })

  it('groups by the type from the column menu its header opens on a click, a folder named «Mappe»', async () => {
    const user = setupUser()
    renderScreen([
      template('Mal A.docx'),
      template('Budsjett.xlsx'),
      template('Rapporter', { isFolder: true }),
      template('Mal B.docx')
    ])
    const type = screen.getByRole('button', { name: strings.TypeLabel })
    expect(type).toHaveAttribute('aria-haspopup', 'menu')
    await user.click(type)
    await user.click(
      screen.getByRole('menuitem', {
        name: libraryStrings.ListGroupByColumnLabel.replace('{0}', strings.TypeLabel)
      })
    )
    expect(
      screen
        .getAllByRole('row')
        .map((row) => row.textContent?.replace(/\s+/g, ' ').trim())
        .filter((text) => text.startsWith(`${strings.TypeLabel}:`))
    ).toEqual([
      `${strings.TypeLabel}: ${strings.FileTypeExcelLabel}(1)`,
      `${strings.TypeLabel}: ${strings.FileTypeFolderLabel}(1)`,
      `${strings.TypeLabel}: ${strings.FileTypeWordLabel}(2)`
    ])
  })

  it('reports the templates the user selects', async () => {
    const user = setupUser()
    const { selectedNames } = renderScreen([template('Mal A.docx'), template('Mal B.docx')])
    // The first checkbox selects all; the rest are one per row, in row order.
    await user.click(screen.getAllByRole('checkbox')[2])
    await waitFor(() => expect(selectedNames()).toEqual(['Mal B.docx']))
  })
})
