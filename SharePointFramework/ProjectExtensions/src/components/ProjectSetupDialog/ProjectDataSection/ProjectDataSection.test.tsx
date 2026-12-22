// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The shared form is stood in for by its heading, the fields it
// is told to hide, its error and two buttons: what the tab hands it, and what it does with a save.
const adapter = {
  updateProjectData: jest.fn(),
  portalDataService: { web: { name: 'hub' } }
}
jest.mock('data', () => ({ SPDataAdapter: adapter }))
const form: { props?: any } = {}
jest.mock('pp365-shared-library', () => {
  const React = jest.requireActual('react')
  return {
    __esModule: true,
    ...jest.requireActual('pp365-shared-library'),
    CustomEditPanel: (props: any) => {
      form.props = props
      return React.createElement(
        'div',
        { role: 'dialog', 'aria-label': props.headerText },
        props.submit.error && React.createElement('p', null, props.submit.error),
        React.createElement(
          'button',
          {
            onClick: () => props.submit.onSubmit({ properties: { GtProjectNumber: 'P-2' } })
          },
          'Lagre'
        ),
        React.createElement('button', { onClick: props.onClose }, 'Lukk')
      )
    }
  }
})

import { AriaLiveAnnouncer } from '@fluentui/react-components'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { announced } from 'pp365-jest-config/lib/announce'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import { format } from 'pp365-shared-library'
import strings from 'ProjectExtensionsStrings'
import * as React from 'react'
import { ProjectSetupDialogContext } from '../context'
import { PROJECT_DATA_SAVED } from '../reducer'
import { ProjectDataSection } from './ProjectDataSection'

/**
 * The «Prosjektdata» tab: the row's filled-in fields in read mode, and for a user who may edit
 * the row, the shared form, whose save reaches the hub's row and the setup.
 */
function field(
  internalName: string,
  displayName: string,
  value: any,
  overrides: Record<string, any> = {}
): any {
  return {
    internalName,
    displayName,
    type: 'Text',
    isEmpty: value === '' || value === null,
    isVisible: () => true,
    getParsedValue: () => value,
    ...overrides
  }
}

const FIELDS = [
  field('Title', 'Tittel', 'Sykkelparkering'),
  field('GtProjectNumber', 'Prosjektnummer', 'P-1'),
  field('GtProjectGoals', 'Målsetting', ''),
  field('GtSiteUrl', 'Områdeadresse', 'https://contoso.sharepoint.com/sites/sykkel')
]

function projectData(overrides: Record<string, any> = {}) {
  return {
    id: 2,
    fields: FIELDS,
    fieldValues: { get: () => '' },
    listId: 'project-data-list',
    canEdit: true,
    ...overrides
  }
}

function renderSection(view: Record<string, any> = {}, unusedProjectData?: any) {
  const dispatch = jest.fn()
  const reload = jest.fn(() => Promise.resolve())
  const projectDataView = { data: projectData(), loadFailed: false, reload, ...view }
  const result = render(
    <AriaLiveAnnouncer>
      <ProjectSetupDialogContext.Provider
        value={
          { props: {}, state: {}, dispatch, projectData: projectDataView, unusedProjectData } as any
        }
      >
        <ProjectDataSection />
      </ProjectSetupDialogContext.Provider>
    </AriaLiveAnnouncer>
  )
  return { ...result, dispatch, reload }
}

const editButton = () => screen.queryByRole('button', { name: strings.ProjectDataEditButtonText })
const nextFrame = () => act(() => new Promise((resolve) => requestAnimationFrame(resolve)))

beforeEach(() => {
  adapter.updateProjectData.mockReset()
  form.props = undefined
})

afterEach(async () => {
  cleanup()
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
})

describe('ProjectDataSection', () => {
  it("shows the row's filled-in fields as names with their values, and breaks no rule axe can check (WCAG 1.3.1)", async () => {
    const { container } = renderSection()
    const list = container.querySelector('dl')
    expect(Array.from(list.querySelectorAll('dt')).map((name) => name.textContent)).toEqual([
      'Tittel',
      'Prosjektnummer'
    ])
    expect(screen.getByText('Sykkelparkering')).toBeInTheDocument()
    expect(screen.getByText('P-1')).toBeInTheDocument()
    // Not the empty field, and not the address that ties the row to the site.
    expect(screen.queryByText('Målsetting')).toBeNull()
    expect(screen.queryByText('Områdeadresse')).toBeNull()
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('names the values the setup leaves out with the template chosen, and only then', () => {
    const { container } = renderSection()
    expect(container.querySelector('.fui-MessageBar')).toBeNull()
    cleanup()
    renderSection(
      {},
      { isAll: false, fieldNames: ['Nytteeier', 'Totalbudsjett'], templateName: 'Veiprosjekt' }
    )
    expect(
      screen.getByText(
        format(strings.ProjectDataUnusedFieldsText, 'Veiprosjekt', 'Nytteeier, Totalbudsjett')
      )
    ).toBeInTheDocument()
    cleanup()
    // Without a template the message above the tabs says it all.
    const none = renderSection({}, { isAll: true, fieldNames: [], templateName: 'Ingen mal' })
    expect(none.container.querySelector('.fui-MessageBar')).toBeNull()
  })

  it('offers to edit the row only to a user who may', () => {
    renderSection({ data: projectData({ canEdit: false }) })
    expect(editButton()).toBeNull()
    cleanup()
    renderSection()
    expect(editButton()).toBeInTheDocument()
  })

  it('shows placeholders while the row is read, and says so when it cannot be', () => {
    const { container } = renderSection({ data: undefined })
    expect(container.querySelector('dl')).toBeNull()
    expect(screen.queryByText(strings.ProjectDataLoadFailedText)).toBeNull()
    cleanup()
    renderSection({ data: undefined, loadFailed: true })
    expect(screen.getByText(strings.ProjectDataLoadFailedText)).toBeInTheDocument()
  })

  it('says so when the row has no values yet', () => {
    renderSection({ data: projectData({ fields: [field('GtProjectGoals', 'Målsetting', '')] }) })
    expect(screen.getByText(strings.ProjectDataEmptyText)).toBeInTheDocument()
  })

  it("opens the row in the shared form, on the hub's list, without the site's address", () => {
    renderSection()
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(editButton())
    expect(screen.getByRole('dialog', { name: strings.ProjectDataEditButtonText })).toBeVisible()
    expect(form.props.fields).toBe(FIELDS)
    expect(form.props.hiddenFields).toEqual(['GtSiteUrl'])
    expect(form.props.targetWeb).toBe(adapter.portalDataService.web)
    expect(form.props.targetListId).toBe('project-data-list')
    expect(form.props.dataAdapter).toBe(adapter)
  })

  it('saves the changed fields to the row, hands the saved row to the setup, shows it and says so (WCAG 4.1.3)', async () => {
    const saved = { id: 2, saved: true }
    adapter.updateProjectData.mockResolvedValue(saved)
    const { dispatch, reload } = renderSection()
    fireEvent.click(editButton())
    fireEvent.click(screen.getByText('Lagre'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(adapter.updateProjectData).toHaveBeenCalledWith(2, { GtProjectNumber: 'P-2' })
    expect(dispatch).toHaveBeenCalledWith(PROJECT_DATA_SAVED(saved as any))
    expect(reload).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(announced()).toContain(strings.ProjectDataSavedText))
    await nextFrame()
    expect(editButton()).toHaveFocus()
  })

  it('keeps the form open and says why when the save fails, and hands the setup nothing', async () => {
    adapter.updateProjectData.mockRejectedValue(new Error('403'))
    const { dispatch, reload } = renderSection()
    fireEvent.click(editButton())
    fireEvent.click(screen.getByText('Lagre'))
    expect(await screen.findByText(strings.ProjectDataSaveFailedText)).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeVisible()
    expect(dispatch).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })

  it('leaves the setup the row it read when the saved row cannot be read back', async () => {
    adapter.updateProjectData.mockResolvedValue(null)
    const { dispatch, reload } = renderSection()
    fireEvent.click(editButton())
    fireEvent.click(screen.getByText('Lagre'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(dispatch).not.toHaveBeenCalled()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('gives the focus back to the button when the form is closed without a save (WCAG 2.4.3)', async () => {
    renderSection()
    fireEvent.click(editButton())
    fireEvent.click(screen.getByText('Lukk'))
    expect(screen.queryByRole('dialog')).toBeNull()
    await nextFrame()
    expect(editButton()).toHaveFocus()
    expect(adapter.updateProjectData).not.toHaveBeenCalled()
  })
})
