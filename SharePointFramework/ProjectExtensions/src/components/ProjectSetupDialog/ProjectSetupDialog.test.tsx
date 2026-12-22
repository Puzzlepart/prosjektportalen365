// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. Native controls preserve Fluent's selection contract without
// coupling these orchestration tests to popup mechanics. Captured announcements allow negative
// assertions after Fluent's short-lived live-region messages have disappeared.
;(globalThis as any).DEBUG = false
const cloud: { resolve: jest.Mock } = { resolve: jest.fn() }
const announcements: string[] = []
jest.mock('./resolveCloudTemplate', () => ({
  resolveCloudTemplate: (template: any) => cloud.resolve(template)
}))
jest.mock('./ExtensionsSection', () => {
  const React = jest.requireActual('react')
  const { useProjectSetupDialogContext } = jest.requireActual('./context')
  return {
    ExtensionsSection: () =>
      React.createElement(
        'ul',
        { 'aria-label': 'Valgte prosjekttillegg' },
        useProjectSetupDialogContext().state.selectedExtensions.map((item: any) =>
          React.createElement('li', { key: item.id }, item.text)
        )
      )
  }
})
jest.mock('./ContentConfigSection', () => {
  const React = jest.requireActual('react')
  const { useProjectSetupDialogContext } = jest.requireActual('./context')
  return {
    ContentConfigSection: () =>
      React.createElement(
        'ul',
        { 'aria-label': 'Valgt standardinnhold' },
        useProjectSetupDialogContext().state.selectedContentConfig.map((item: any) =>
          React.createElement('li', { key: item.id }, item.text)
        )
      )
  }
})
/** The project data as saved in the dialog, and what the dialog asked the tab's read for. */
const EDITED_PROJECT_DATA = { id: 2, Title: 'Redigert' }
const projectDataReads: unknown[] = []
/** What of the project data the template with an id leaves out, as `useUnusedProjectData` finds it. */
const unusedByTemplate: Record<string, any> = {}
jest.mock('./ProjectDataSection', () => {
  const React = jest.requireActual('react')
  const { useProjectSetupDialogContext } = jest.requireActual('./context')
  const { PROJECT_DATA_SAVED } = jest.requireActual('./reducer')
  const view = { loadFailed: false, reload: () => Promise.resolve() }
  return {
    useProjectDataView: (id: unknown) => {
      projectDataReads.push(id)
      return view
    },
    useUnusedProjectData: ({ selectedTemplate }: any) => unusedByTemplate[selectedTemplate?.id],
    ProjectDataSection: () => {
      const { dispatch, projectData } = useProjectSetupDialogContext()
      return React.createElement(
        'div',
        { 'aria-label': 'Prosjektdata i lesemodus' },
        projectData === view ? 'Lest for dialogen' : null,
        React.createElement(
          'button',
          { onClick: () => dispatch(PROJECT_DATA_SAVED(EDITED_PROJECT_DATA)) },
          'Lagre prosjektdata'
        )
      )
    }
  }
})
jest.mock('@fluentui/react-components', () => {
  const actual = jest.requireActual('@fluentui/react-components')
  const React = jest.requireActual('react')
  /**
   * Adapts native option changes to Fluent's selection callback; the button that opens the list
   * takes its `expandIcon` props.
   */
  const Combobox = ({
    placeholder,
    disabled,
    selectedOptions,
    onOptionSelect,
    expandIcon,
    children
  }: any) =>
    React.createElement(
      React.Fragment,
      null,
      React.createElement(
        'select',
        {
          'aria-label': placeholder,
          disabled,
          value: selectedOptions?.[0] ?? '',
          onChange: (event: any) => {
            const option = event.target.options[event.target.selectedIndex]
            onOptionSelect?.(event, {
              optionValue: option.value,
              optionText: option.textContent,
              selectedOptions: [option.value]
            })
          }
        },
        React.createElement('option', { value: '' }),
        children
      ),
      React.createElement('span', {
        role: 'button',
        'aria-label': expandIcon?.['aria-label'] ?? 'Open'
      })
    )
  /** Supplies native options to the combobox stand-in. */
  const Option = ({ value, text, disabled }: any) =>
    React.createElement('option', { value, disabled }, text)
  /** Records announcements while retaining Fluent's live-region behavior. */
  const useAnnounce = () => {
    const { announce } = actual.useAnnounce()
    return React.useMemo(
      () => ({
        announce: (message: string, options: any) => {
          announcements.push(message)
          announce(message, options)
        }
      }),
      [announce]
    )
  }
  return { __esModule: true, ...actual, Combobox, Option, useAnnounce }
})

import { AriaLiveAnnouncer } from '@fluentui/react-components'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import strings from 'ProjectExtensionsStrings'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import { format, getComboboxExpandIconProps } from 'pp365-shared-library'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import * as React from 'react'
import { ProjectSetupValidation } from '../../extensions/projectSetup/types'
import { ProjectSetupDialog } from './ProjectSetupDialog'
import { TEMPLATES, extension, setupData, template } from './testFixtures'
import { announced } from 'pp365-jest-config/lib/announce'

const CLOUD = template(3, 'Skymal', { isCloudTemplate: true })

function renderDialog(props: Record<string, any> = {}) {
  const onSubmit = jest.fn()
  const onDismiss = jest.fn()
  render(
    <AriaLiveAnnouncer>
      <ProjectSetupDialog
        data={setupData()}
        version='v1.15.0'
        onSubmit={onSubmit}
        onDismiss={onDismiss}
        {...props}
      />
    </AriaLiveAnnouncer>
  )
  return { onSubmit, onDismiss }
}

const picker = () => screen.getByLabelText(strings.ProjectTemplateSelectorSearchPlaceholder)
const submit = () => screen.getByText(strings.ProjectSetupDialogSubmitButtonText).closest('button')
const extensionsTab = () =>
  screen.getByRole('tab', { name: new RegExp(strings.ExtensionsSectionHeaderText) })
const listed = (label: string) =>
  within(screen.getByLabelText(label))
    .queryAllByRole('listitem')
    .map((item) => item.textContent)

afterEach(async () => {
  cleanup()
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
})

describe('ProjectSetupDialog', () => {
  it('preselects the default template with its extensions and list content, and sets up with them', () => {
    const { onSubmit } = renderDialog()
    expect(screen.getByText(strings.ProjectSetupDialogTitle)).toBeInTheDocument()
    expect(screen.getByText(strings.ProjectSetupDialogInfoText)).toBeInTheDocument()
    expect(picker()).toHaveValue('1')
    expect(listed('Valgt standardinnhold')).toEqual(['Fasesjekkliste'])
    fireEvent.click(extensionsTab())
    expect(listed('Valgte prosjekttillegg')).toEqual(['Gevinstoversikt'])
    fireEvent.click(submit())
    const [state] = onSubmit.mock.calls[0]
    expect(state.selectedTemplate.text).toBe('Standardmal')
    expect(state.selectedExtensions.map(({ text }) => text)).toEqual(['Gevinstoversikt'])
    expect(state.selectedContentConfig.map(({ text }) => text)).toEqual(['Fasesjekkliste'])
  })

  it("sets up with another template's selection once that template is chosen", () => {
    const { onSubmit } = renderDialog()
    fireEvent.change(picker(), { target: { value: '2' } })
    expect(listed('Valgt standardinnhold')).toEqual(['Fasesjekkliste', 'Planner'])
    fireEvent.click(extensionsTab())
    expect(listed('Valgte prosjekttillegg')).toEqual(['Risikomatrise'])
    fireEvent.click(submit())
    expect(onSubmit.mock.calls[0][0].selectedTemplate.text).toBe('Byggeprosjekt')
  })

  it('runs without a template on a project that has one, unless a template is chosen', () => {
    const { onSubmit } = renderDialog({ data: setupData({ hasExistingTemplate: true }) })
    expect(screen.getByLabelText(strings.ProjectTemplateSelectorNoTemplateRadioLabel)).toBeChecked()
    expect(screen.queryByLabelText(strings.ProjectTemplateSelectorSearchPlaceholder)).toBeNull()
    fireEvent.click(submit())
    expect(onSubmit.mock.calls[0][0].selectedTemplate.text).toBe(
      strings.ProjectTemplateSelectorNoTemplateLabel
    )
    fireEvent.click(screen.getByLabelText(strings.ProjectTemplateSelectorSelectTemplateRadioLabel))
    expect(picker()).toHaveValue('1')
  })

  it('names the button that opens the templates from the strings, not «Open» (WCAG 3.1.2, 4.1.2)', () => {
    renderDialog()
    expect(
      screen.getByLabelText(getComboboxExpandIconProps()['aria-label'], { selector: 'span' })
    ).toBeInTheDocument()
  })

  it('names its choice of whether to use a template (WCAG 1.3.1, 4.1.2)', () => {
    renderDialog({ data: setupData({ hasExistingTemplate: true }) })
    expect(
      screen.getByRole('radiogroup', { name: strings.ProjectTemplateSelectorModeLabel })
    ).toBeInTheDocument()
  })

  it('ties each section to its tab, which tells how many are chosen in it, and breaks no rule axe can check (WCAG 1.3.1, 4.1.2)', async () => {
    renderDialog()
    const name = format(strings.ConfigTabSelectedLabel, strings.ContentConfigSectionHeaderText, 1)
    expect(screen.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true')
    expect(
      within(screen.getByRole('tabpanel', { name })).getByText('Fasesjekkliste')
    ).toBeInTheDocument()
    expect(await axeComponent(screen.getByRole('alertdialog'))).toHaveNoViolations()
  })

  it('has the list content first and opens on it, and on the extensions when there is no list content', () => {
    renderDialog()
    const [first, second] = screen.getAllByRole('tab')
    expect(first).toHaveAccessibleName(new RegExp(strings.ContentConfigSectionHeaderText))
    expect(first).toHaveAttribute('aria-selected', 'true')
    expect(second).toBe(extensionsTab())
    cleanup()
    renderDialog({ data: setupData({ contentConfig: [] }) })
    expect(extensionsTab()).toHaveAttribute('aria-selected', 'true')
  })

  it('lets the keyboard reach a section with nothing to choose, which says so (WCAG 2.1.1, 1.3.1)', () => {
    // A disabled tab is skipped by the keyboard, and why it was disabled was only in its tooltip.
    renderDialog({ data: setupData({ extensions: [] }) })
    const tab = screen.getByRole('tab', { name: new RegExp(strings.ExtensionsSectionHeaderText) })
    expect(tab).not.toBeDisabled()
    fireEvent.click(tab)
    expect(tab).toHaveAttribute('aria-selected', 'true')
    expect(
      within(screen.getByRole('tabpanel')).getByText(strings.ExtensionsSectionDisabledTooltip)
    ).toBeInTheDocument()
  })

  it('tells while a cloud template is read, and when it is ready (WCAG 4.1.3)', async () => {
    let finish: (value: any) => void
    cloud.resolve.mockImplementation(() => new Promise((resolve) => (finish = resolve)))
    renderDialog({ data: setupData({ templates: [...TEMPLATES, CLOUD] }) })
    fireEvent.change(picker(), { target: { value: '3' } })
    await waitFor(() => expect(announced()).toContain(strings.CloudTemplateResolvingMessage))
    // A hidden message's announcement waited in the queue and came out with this one.
    expect(announced()).not.toContain(strings.ProjectDataFoundTitle)
    await act(async () =>
      finish({
        templateId: 3,
        package: { manifest: { cloudCompatible: true } },
        extensions: [],
        contentConfig: []
      })
    )
    await waitFor(() => expect(announced()).toContain(strings.CloudTemplateResolved), {
      timeout: 10_000
    })
  })

  it('does not tell a cloud template is ready when another template is chosen while it is read (WCAG 4.1.3)', async () => {
    cloud.resolve.mockImplementation(() => new Promise(() => undefined))
    renderDialog({ data: setupData({ templates: [...TEMPLATES, CLOUD] }) })
    fireEvent.change(picker(), { target: { value: '3' } })
    await waitFor(() => expect(announcements).toContain(strings.CloudTemplateResolvingMessage))
    // Choosing another template stops the reading, with nothing read: «ready» was said all the same.
    announcements.length = 0
    fireEvent.change(picker(), { target: { value: '2' } })
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    expect(announcements).not.toContain(strings.CloudTemplateResolved)
  })

  it('cannot set up a project without a template to choose', () => {
    renderDialog({ data: setupData({ templates: [] }) })
    expect(submit()).toBeDisabled()
  })

  it('says which steps it is configured to run', () => {
    renderDialog({ tasks: ['SitePermissions', 'ApplyTemplate'] })
    expect(screen.getByText(strings.ConfiguredSpecifiedTaskTitle)).toBeInTheDocument()
    expect(
      screen.getByText(
        format(strings.ConfiguredSpecifiedTaskMessage, 'SitePermissions, ApplyTemplate')
      )
    ).toBeInTheDocument()
  })

  it('says when project data was found for the project, above the tabs, the last of which shows them', () => {
    projectDataReads.length = 0
    renderDialog({ data: setupData({ projectData: { id: 2, Title: 'Frisbeegolfbane' } }) })
    const message = screen.getByText(strings.ProjectDataFoundTitle)
    expect(message).toBeVisible()
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(3)
    expect(tabs[2]).toHaveAccessibleName(strings.ProjectDataTabText)
    // The message comes before the tabs it points at, in the reading order too.
    expect(message.compareDocumentPosition(tabs[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // The row is read for the dialog, by its id, whether or not the tab is opened.
    expect(projectDataReads).toContain(2)
  })

  it('says nothing of project data when there is none, not even to a screen reader, and has no tab for them (WCAG 4.1.3)', () => {
    // A message bar announces itself when it mounts, hidden or not.
    renderDialog()
    expect(screen.queryByText(strings.ProjectDataFoundTitle)).toBeNull()
    expect(screen.getAllByRole('tab')).toHaveLength(2)
    expect(screen.queryByRole('tab', { name: strings.ProjectDataTabText })).toBeNull()
  })

  it('shows the project data in a tab of their own, whose panel the keyboard can scroll, and breaks no rule axe can check (WCAG 2.1.1, 1.3.1)', async () => {
    renderDialog({ data: setupData({ projectData: { id: 2 } }) })
    const tab = screen.getByRole('tab', { name: strings.ProjectDataTabText })
    fireEvent.click(tab)
    expect(tab).toHaveAttribute('aria-selected', 'true')
    const panel = screen.getByRole('tabpanel', { name: strings.ProjectDataTabText })
    expect(within(panel).getByLabelText('Prosjektdata i lesemodus')).toHaveTextContent(
      'Lest for dialogen'
    )
    // Read, not chosen from: with no control in it, the panel itself takes the focus.
    expect(panel).toHaveAttribute('tabindex', '0')
    expect(await axeComponent(screen.getByRole('alertdialog'))).toHaveNoViolations()
    fireEvent.click(
      screen.getByRole('tab', { name: new RegExp(strings.ContentConfigSectionHeaderText) })
    )
    expect(screen.getByRole('tabpanel')).not.toHaveAttribute('tabindex')
  })

  it('warns of project data the setup leaves out as the template is chosen, and still sets the project up', () => {
    unusedByTemplate[2] = {
      isAll: false,
      fieldNames: ['Nytteeier'],
      templateName: 'Byggeprosjekt'
    }
    const { onSubmit } = renderDialog({ data: setupData({ projectData: { id: 2 } }) })
    expect(screen.getByText(strings.ProjectDataFoundMessage)).toBeVisible()
    fireEvent.change(picker(), { target: { value: '2' } })
    expect(
      screen.getByText(format(strings.ProjectDataSomeUnusedMessage, 'Byggeprosjekt'))
    ).toBeVisible()
    fireEvent.click(submit())
    expect(onSubmit).toHaveBeenCalledTimes(1)
    fireEvent.change(picker(), { target: { value: '1' } })
    expect(screen.getByText(strings.ProjectDataFoundMessage)).toBeVisible()
    delete unusedByTemplate[2]
  })

  it('stays on the project data when a template that changes the other tabs is chosen', async () => {
    // A cloud template has nothing to choose until its package is read, and then it has: the
    // dialog moves to the first tab with something in it, unless the user reads the project data.
    cloud.resolve.mockImplementation(() =>
      Promise.resolve({
        templateId: 3,
        package: { manifest: { cloudCompatible: true } },
        extensions: [extension(5, 'Skytillegg')],
        contentConfig: []
      })
    )
    renderDialog({
      data: setupData({ templates: [...TEMPLATES, CLOUD], projectData: { id: 2 } })
    })
    const tab = screen.getByRole('tab', { name: strings.ProjectDataTabText })
    fireEvent.click(tab)
    fireEvent.change(picker(), { target: { value: '3' } })
    await waitFor(() => expect(submit()).toBeEnabled())
    expect(tab).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByLabelText('Prosjektdata i lesemodus')).toBeInTheDocument()
  })

  it('sets the project up with the project data as saved in the dialog, and with those the setup read when none were saved', () => {
    const untouched = renderDialog({ data: setupData({ projectData: { id: 2 } }) })
    fireEvent.click(submit())
    // The setup lays the dialog's choices over its data: no key here keeps the row it read.
    expect('projectData' in untouched.onSubmit.mock.calls[0][0]).toBe(false)
    cleanup()
    const { onSubmit } = renderDialog({ data: setupData({ projectData: { id: 2 } }) })
    fireEvent.click(screen.getByRole('tab', { name: strings.ProjectDataTabText }))
    fireEvent.click(screen.getByText('Lagre prosjektdata'))
    fireEvent.click(submit())
    expect(onSubmit.mock.calls[0][0].projectData).toBe(EDITED_PROJECT_DATA)
  })

  it('warns before setup that the project is not registered in the portfolio without write access to the hub', () => {
    renderDialog({ data: setupData({ hasHubWriteAccess: false }) })
    expect(screen.getByText(strings.NoHubWriteAccessTitle)).toBeInTheDocument()
    expect(submit()).toBeEnabled()
  })

  it('does not warn about the hub when the user can write to it, or it could not be checked', () => {
    renderDialog({ data: setupData({ hasHubWriteAccess: true }) })
    expect(screen.queryByText(strings.NoHubWriteAccessTitle)).toBeNull()
    cleanup()
    renderDialog()
    expect(screen.queryByText(strings.NoHubWriteAccessTitle)).toBeNull()
  })

  it('shows the warning about the hub in the dialog, where a screen reader reads it, and breaks no rule axe can check (WCAG 1.3.1)', async () => {
    renderDialog({ data: setupData({ hasHubWriteAccess: false }) })
    const dialog = screen.getByRole('alertdialog')
    expect(within(dialog).getByText(strings.NoHubWriteAccessTitle)).toBeInTheDocument()
    expect(await axeComponent(dialog)).toHaveNoViolations()
  })

  it('warns that Planner needs membership of the group', () => {
    renderDialog({ validation: ProjectSetupValidation.UserNotGroupMember })
    expect(screen.getByText(strings.PlannerMemberWarningMessage)).toBeInTheDocument()
  })

  it('closes', () => {
    const { onDismiss } = renderDialog()
    fireEvent.click(screen.getByText(strings.CloseModalText))
    expect(onDismiss).toHaveBeenCalled()
  })

  it('sets up from a cloud template once its package has been read', async () => {
    cloud.resolve.mockImplementation(() =>
      Promise.resolve({
        templateId: 3,
        package: { manifest: { cloudCompatible: true } },
        extensions: [extension(5, 'Skytillegg')],
        contentConfig: []
      })
    )
    const { onSubmit } = renderDialog({ data: setupData({ templates: [...TEMPLATES, CLOUD] }) })
    fireEvent.change(picker(), { target: { value: '3' } })
    expect(screen.getByText(strings.CloudTemplateResolvingMessage)).toBeInTheDocument()
    expect(submit()).toBeDisabled()
    expect(await screen.findByText('Skytillegg')).toBeInTheDocument()
    expect(cloud.resolve).toHaveBeenCalledWith(CLOUD)
    fireEvent.click(submit())
    expect(onSubmit.mock.calls[0][0].resolvedCloudTemplate.templateId).toBe(3)
  })

  it('warns when a cloud template holds content this hub cannot take', async () => {
    cloud.resolve.mockImplementation(() =>
      Promise.resolve({
        templateId: 3,
        package: { manifest: { cloudCompatible: false } },
        extensions: [],
        contentConfig: []
      })
    )
    renderDialog({ data: setupData({ templates: [...TEMPLATES, CLOUD] }) })
    fireEvent.change(picker(), { target: { value: '3' } })
    expect(
      await screen.findByText(format(strings.CloudTemplateNotCompatibleWarning, 'Skymal'))
    ).toBeInTheDocument()
  })

  it('says so when a cloud template cannot be read, and counts the failure for the setup', async () => {
    // Usage statistics are the real ones, counting in the window's memory from nothing.
    startTestTelemetry()
    // As the package loader fails: its error has the status on it, and the text is not read.
    cloud.resolve.mockImplementation(() =>
      Promise.reject(
        Object.assign(new Error('Failed to download package (HTTP 404 Not Found)'), { status: 404 })
      )
    )
    renderDialog({ data: setupData({ templates: [...TEMPLATES, CLOUD] }) })
    fireEvent.change(picker(), { target: { value: '3' } })
    expect(await screen.findByText(strings.CloudTemplateResolveErrorMessage)).toBeInTheDocument()
    expect(submit()).toBeDisabled()
    // The wizard is a React root of its own: it counts under the setup's alias without a provider.
    expect(countedTelemetry()).toEqual({
      usage: {},
      errors: { 'ProjectSetup not_found 404': 1 },
      timings: {}
    })
  })
})
