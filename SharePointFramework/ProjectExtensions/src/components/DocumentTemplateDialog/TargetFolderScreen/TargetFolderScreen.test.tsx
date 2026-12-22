// The data adapter reaches SharePoint, so it is mocked before the component is imported.
jest.mock('data', () => ({
  SPDataAdapter: { getFolders: jest.fn() }
}))

// An open Fluent menu is positioned against its target, slow under jsdom: the column menu is its
// own items as buttons (the harness's stand-in).
jest.mock('pp365-shared-library', () =>
  jest.requireActual('pp365-jest-config/lib/columnMenuStandIn').withColumnMenuStandIn()
)

import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as React from 'react'
import * as strings from 'ProjectExtensionsStrings'
import { SPDataAdapter } from 'data'
import { TemplateSelectorContext } from '../../../extensions/templateSelector/context'
import { DocumentTemplateDialogContext } from '../context'
import reducer, { initState } from '../reducer'
import { TargetFolderScreen } from './index'

/**
 * The screen reads only these fields off `SPFolder`, so a stand-in keeps the test away from the
 * model's SharePoint dependencies.
 */
function folder(name: string, overrides: Record<string, any> = {}) {
  return {
    id: name,
    name,
    url: `/sites/x/${name}`,
    folders: [] as any[],
    isLibrary: false,
    ...overrides
  }
}

/** The screen in the dialog's state, as the dialog holds it. */
const Harness: React.FC<{ context: any }> = ({ context }) => {
  const [state, dispatch] = React.useReducer(reducer, context, initState)
  return (
    <TemplateSelectorContext.Provider value={context}>
      <DocumentTemplateDialogContext.Provider value={{ state, dispatch }}>
        <TargetFolderScreen />
      </DocumentTemplateDialogContext.Provider>
    </TemplateSelectorContext.Provider>
  )
}

function renderScreen({
  libraries = [] as any[],
  currentLibrary = folder('Dokumenter', { isLibrary: true })
} = {}) {
  const getFolders = SPDataAdapter.getFolders as jest.Mock
  getFolders.mockReset()
  render(
    <Harness
      context={{
        currentLibrary,
        libraries: [currentLibrary, ...libraries],
        currentFolderUrl: ''
      }}
    />
  )
  return { getFolders }
}

const setupUser = () => userEvent.setup({ pointerEventsCheck: 0 })

const libraryStrings = jest.requireActual('SharedLibraryStrings')

/** The folders' names in the order the rows show them. */
const folderNames = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent?.trim())

describe('TargetFolderScreen', () => {
  it('explains what the screen is for', () => {
    renderScreen()
    expect(
      screen.getByText(strings.DocumentTemplateDialogScreenTargetFolderInfoTitle)
    ).toBeInTheDocument()
  })

  it('searches the folders, offers no filters, and sorts by name from the column menu, the sort taken away when chosen again (D78)', async () => {
    const user = setupUser()
    renderScreen({
      currentLibrary: folder('Dokumenter', {
        isLibrary: true,
        folders: [folder('Bravo'), folder('Alfa'), folder('Charlie')]
      })
    })
    expect(screen.queryByRole('button', { name: strings.ShowHideFiltersLabel })).toBeNull()
    const name = screen.getByRole('button', { name: strings.NameLabel })
    await user.click(name)
    // Only the sorts: a folder has nothing but its name to group by.
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      libraryStrings.ListSortAToZLabel,
      libraryStrings.ListSortZToALabel
    ])
    await user.click(screen.getByRole('menuitem', { name: libraryStrings.ListSortZToALabel }))
    expect(folderNames()).toEqual(['Charlie', 'Bravo', 'Alfa'])
    await user.click(name)
    await user.click(screen.getByRole('menuitem', { name: libraryStrings.ListSortZToALabel }))
    expect(folderNames()).toEqual(['Alfa', 'Bravo', 'Charlie'])
    await user.type(
      screen.getByRole('searchbox', { name: strings.TargetFolderSearchPlaceholder }),
      'br'
    )
    expect(folderNames()).toEqual(['Bravo'])
  })

  it("lists the library's folders by name, sorted", () => {
    renderScreen({
      currentLibrary: folder('Dokumenter', {
        isLibrary: true,
        folders: [folder('Rapporter'), folder('Avtaler')]
      })
    })
    expect(screen.getByText(strings.NameLabel)).toBeInTheDocument()
    const first = screen.getByText('Avtaler')
    const second = screen.getByText('Rapporter')
    expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // A name too long for its column ends in «…», whole in the link's tooltip (WCAG 1.4.12): it
    // was cut off mid-letter.
    expect(screen.getByRole('button', { name: 'Avtaler' })).toHaveAttribute('title', 'Avtaler')
  })

  it('opens a folder and lists what is inside it, and the trail leads back to the library', async () => {
    const user = setupUser()
    // The trail reads the folder's place from its URL, below the site and the library.
    const { getFolders } = renderScreen({
      currentLibrary: folder('Dokumenter', {
        isLibrary: true,
        folders: [folder('Rapporter', { url: '/sites/x/Dokumenter/Rapporter' })]
      })
    })
    getFolders.mockResolvedValue([folder('2026', { url: '/sites/x/Dokumenter/Rapporter/2026' })])
    await user.click(screen.getByText('Rapporter'))
    await waitFor(() => expect(getFolders).toHaveBeenCalledWith('/sites/x/Dokumenter/Rapporter'))
    expect(await screen.findByText('2026')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Dokumenter' }))
    expect(await screen.findByText('Rapporter')).toBeInTheDocument()
    expect(screen.queryByText('2026')).toBeNull()
  })

  it('names its folder trail, and moves the focus to a folder opened and back to its link (WCAG 2.4.3, 2.4.6)', async () => {
    const user = setupUser()
    const { getFolders } = renderScreen({
      currentLibrary: folder('Dokumenter', {
        isLibrary: true,
        folders: [folder('Rapporter', { url: '/sites/x/Dokumenter/Rapporter' })]
      })
    })
    getFolders.mockResolvedValue([folder('2026', { url: '/sites/x/Dokumenter/Rapporter/2026' })])
    const trail = () => screen.getByRole('navigation', { name: strings.FolderNavigationLabel })
    await user.click(screen.getByRole('button', { name: 'Rapporter' }))
    await screen.findByText('2026')
    expect(within(trail()).getByRole('button', { name: 'Rapporter' })).toHaveFocus()
    await user.click(within(trail()).getByRole('button', { name: 'Dokumenter' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Rapporter' })).toHaveFocus())
  })

  it('says so when a folder is empty', async () => {
    const user = setupUser()
    const { getFolders } = renderScreen({
      currentLibrary: folder('Dokumenter', { isLibrary: true, folders: [folder('Tom')] })
    })
    getFolders.mockResolvedValue([])
    await user.click(screen.getByText('Tom'))
    expect(await screen.findByText(strings.NoFoldersAvailableText)).toBeInTheDocument()
  })

  it('marks the folder whose row is selected, and unmarks it on a second click', async () => {
    const user = setupUser()
    const { getFolders } = renderScreen({
      currentLibrary: folder('Dokumenter', {
        isLibrary: true,
        folders: [folder('Rapporter'), folder('Avtaler')]
      })
    })
    // The row, not the name: the name enters the folder.
    const row = () => screen.getByText('Rapporter').closest('[role=row]')
    await user.click(row())
    expect(row()).toHaveAttribute('aria-selected', 'true')
    expect(getFolders).not.toHaveBeenCalled()
    await user.click(row())
    expect(row()).toHaveAttribute('aria-selected', 'false')
  })

  it('offers the other libraries when there are several, and opens one', async () => {
    const user = setupUser()
    const { getFolders } = renderScreen({ libraries: [folder('Bilder', { isLibrary: true })] })
    await user.click(screen.getByRole('button', { name: strings.Library }))
    expect(await screen.findByText('Bilder')).toBeInTheDocument()
    getFolders.mockResolvedValue([folder('Ferie')])
    await user.click(screen.getByText('Bilder'))
    await waitFor(() => expect(getFolders).toHaveBeenCalledWith('/sites/x/Bilder'))
    expect(await screen.findByText('Ferie')).toBeInTheDocument()
  })

  it("gives the focus to the opened library's step in the trail, as for a folder (WCAG 2.4.3)", async () => {
    // The library's link leaves the page with the list of libraries.
    const user = setupUser()
    const { getFolders } = renderScreen({ libraries: [folder('Bilder', { isLibrary: true })] })
    getFolders.mockResolvedValue([folder('Ferie')])
    await user.click(screen.getByRole('button', { name: strings.Library }))
    await user.click(await screen.findByRole('button', { name: 'Bilder' }))
    expect(await screen.findByText('Ferie')).toBeInTheDocument()
    const trail = screen.getByRole('navigation', { name: strings.FolderNavigationLabel })
    await waitFor(() => expect(within(trail).getByRole('button', { name: 'Bilder' })).toHaveFocus())
  })
})
