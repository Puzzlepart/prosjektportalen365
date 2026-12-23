// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The render field has tests of its own: here it keeps the props
// the panel gives it, and renders nothing.
const renderField: { props?: Record<string, any> } = {}
jest.mock('../ItemColumn/ColumnDataTypeField', () => ({
  ColumnDataTypeField: (props: Record<string, any>) => {
    renderField.props = props
    return null
  }
}))

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { TelemetryProvider } from '../../telemetry'
import { countedTelemetry, startTestTelemetry } from '../../telemetry/__fixtures__/testFixtures'
import { IListColumn } from '../../types'
import { format } from '../../util/format'
import { ColumnFormPanel } from './ColumnFormPanel'
import { IColumnFormList, IColumnFormPanelProps } from './types'

/**
 * The shared column panel against a stand-in list: what an existing column keeps, the fields a
 * list adds (the sort order kept, the category, the pages and filtering, a render change for every
 * view), the values a save hands the list and the saved column it hands on, the widths the user
 * did not change, refusals told and counted once, what cannot be deleted and why, a managed
 * property another column shows, and the search property suggested from the internal name.
 */
const existing = (extra: Record<string, any> = {}) =>
  ({
    key: 'GtDeliveryStatus',
    id: 7,
    fieldName: 'GtDeliveryStatusOWSCHCS',
    name: 'Status',
    internalName: 'GtDeliveryStatus',
    sortOrder: 30,
    minWidth: 120,
    maxWidth: 200,
    dataType: 'text',
    data: { isGroupable: true, visibility: ['Portfolio'] },
    ...extra
  }) as unknown as IListColumn

const projectNumber = {
  key: 'GtProjectNumber',
  id: 3,
  name: 'Prosjektnummer',
  fieldName: 'GtProjectNumberOWSTEXT',
  minWidth: 100
} as unknown as IListColumn

function list(extra: Partial<IColumnFormList> = {}): IColumnFormList {
  return {
    save: jest.fn((values) => Promise.resolve({ key: 'saved', name: values.name, minWidth: 100 })),
    delete: jest.fn().mockResolvedValue(true),
    displayNameDescription: 'Navnet kolonnen vises med.',
    renderDescription: 'Hvordan verdiene vises.',
    deleteConfirmation: { title: 'Vil du slette?', subText: 'Kolonnen slettes fra listen.' },
    sortOrder: { min: 10, max: 990 },
    ...extra
  }
}

function renderPanel(props: Partial<IColumnFormPanelProps> = {}) {
  const callbacks = { onSaved: jest.fn(), onDeleted: jest.fn(), onDismiss: jest.fn() }
  const panelList = props.list ?? list()
  render(
    <TelemetryProvider component='PortfolioOverviewWebPart'>
      <ColumnFormPanel open list={panelList} columns={[]} {...callbacks} {...props} />
    </TelemetryProvider>
  )
  return { ...callbacks, list: panelList }
}

const field = (label: string) => screen.getByLabelText(label, { exact: false })
const button = (text: string) => screen.getByText(text).closest('button')

beforeEach(() => {
  startTestTelemetry()
  renderField.props = undefined
})

afterEach(async () => {
  cleanup()
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
})

describe('ColumnFormPanel', () => {
  it("keeps an existing column's internal name and search property read-only, saying why (WCAG 2.1.1, 3.3.2)", () => {
    renderPanel({ column: existing() })
    for (const label of [
      strings.ColumnFormInternalNameLabel,
      strings.ColumnFormSearchPropertyLabel
    ]) {
      const input = field(label)
      expect(input).not.toBeDisabled()
      expect(input).toHaveAttribute('readonly')
      expect(input).toHaveAccessibleDescription(
        expect.stringContaining(strings.ColumnFormFieldLockedText)
      )
    }
    // The sort order changes, unless the list keeps it.
    expect(field(strings.ColumnFormSortOrderLabel)).not.toHaveAttribute('readonly')
  })

  it("keeps an existing column's sort order where the list says so, saying why", () => {
    renderPanel({
      column: existing(),
      list: list({ sortOrder: { min: 40, max: 400, lockedWhenEditing: true } })
    })
    const sortOrder = field(strings.ColumnFormSortOrderLabel)
    expect(sortOrder).toHaveAttribute('readonly')
    expect(sortOrder).toHaveAttribute('max', '400')
    expect(sortOrder).toHaveAccessibleDescription(
      expect.stringContaining(strings.ColumnFormFieldLockedText)
    )
  })

  it("shows the list's category read-only, saying where it comes from (WCAG 2.1.1, 3.3.2)", () => {
    renderPanel({ column: existing(), list: list({ category: 'Leveranser' }) })
    const category = field(strings.ColumnFormCategoryLabel)
    expect(category).not.toBeDisabled()
    expect(category).toHaveAttribute('readonly')
    expect(category).toHaveValue('Leveranser')
    expect(category).toHaveAccessibleDescription(
      expect.stringContaining(strings.ColumnFormReadOnlyFromDataSourceText)
    )
  })

  it('offers the pages and filtering only where the list has them, and shows what the column has', async () => {
    renderPanel({ column: existing() })
    expect(screen.queryByText(strings.ColumnFormVisibilityLabel)).toBeNull()
    expect(screen.queryByText(strings.ColumnFormIsRefinableLabel)).toBeNull()
    cleanup()
    renderPanel({
      column: existing({ isRefinable: true }),
      list: list({
        visibilityOptions: [
          { value: 'Frontpage', text: 'Prosjektforside' },
          { value: 'Portfolio', text: 'Porteføljeoversikt' }
        ],
        refinable: true
      })
    })
    await waitFor(() =>
      expect(field(strings.ColumnFormVisibilityLabel)).toHaveValue('Porteføljeoversikt')
    )
    expect(field(strings.ColumnFormIsRefinableLabel)).toBeChecked()
    expect(field(strings.ColumnFormIsGroupableLabel)).toBeChecked()
  })

  it('lets a change of how a column renders apply to every view, only where the list allows it and for an existing column', () => {
    renderPanel({ column: existing() })
    expect(renderField.props.persistRenderGloballyField).toBeUndefined()
    expect(renderField.props.description).toBe('Hvordan verdiene vises.')
    cleanup()
    renderPanel({ column: existing(), list: list({ persistRenderGlobally: true }) })
    expect(renderField.props.persistRenderGloballyField).toMatchObject({ hidden: false })
    cleanup()
    renderPanel({ list: list({ persistRenderGlobally: true }) })
    expect(renderField.props.persistRenderGloballyField).toMatchObject({ hidden: true })
  })

  it('saves a new column through the list, and hands on the column the list made', async () => {
    const { list: panelList, onSaved } = renderPanel({ list: list({ newColumnMaxWidth: 150 }) })
    fireEvent.change(field(strings.ColumnFormInternalNameLabel), { target: { value: 'GtCost' } })
    fireEvent.change(field(strings.ColumnFormSearchPropertyLabel), {
      target: { value: 'GtCostOWSCURR' }
    })
    fireEvent.change(field(strings.ColumnFormDisplayNameLabel), { target: { value: 'Kostnad' } })
    fireEvent.click(button(strings.ColumnFormSaveButtonLabel))
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(panelList.save).toHaveBeenCalledWith(
      expect.objectContaining({
        internalName: 'GtCost',
        fieldName: 'GtCostOWSCURR',
        name: 'Kostnad',
        renderAs: 'Text',
        sortOrder: 100,
        minWidth: 100,
        maxWidth: 150,
        visibility: []
      }),
      expect.objectContaining({ edited: undefined, persistRenderGlobally: false })
    )
    expect(onSaved).toHaveBeenCalledWith({ key: 'saved', name: 'Kostnad', minWidth: 100 }, true)
  })

  it('tells the list which widths the user left as the column had them', async () => {
    const { list: panelList, onSaved } = renderPanel({ column: existing() })
    fireEvent.click(button(strings.ColumnFormSaveButtonLabel))
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(expect.anything(), false))
    expect((panelList.save as jest.Mock).mock.calls[0][1]).toMatchObject({
      isMinWidthUnchanged: true,
      isMaxWidthUnchanged: true
    })
    fireEvent.change(field(strings.ColumnFormMinWidthLabel), { target: { value: '140' } })
    fireEvent.click(button(strings.ColumnFormSaveButtonLabel))
    await waitFor(() => expect(panelList.save).toHaveBeenCalledTimes(2))
    expect((panelList.save as jest.Mock).mock.calls[1][1]).toMatchObject({
      isMinWidthUnchanged: false,
      isMaxWidthUnchanged: true
    })
    expect((panelList.save as jest.Mock).mock.calls[1][0].minWidth).toBe(140)
  })

  it('says so when the list refuses a save, and counts the refusal once by its code', async () => {
    const panelList = list()
    ;(panelList.save as jest.Mock).mockRejectedValueOnce(
      Object.assign(new Error('Du har ikke tilgang til listen'), { status: 403 })
    )
    const { onSaved } = renderPanel({ column: existing(), list: panelList })
    fireEvent.click(button(strings.ColumnFormSaveButtonLabel))
    expect(await screen.findByText('Du har ikke tilgang til listen')).toBeInTheDocument()
    expect(onSaved).not.toHaveBeenCalled()
    expect(countedTelemetry().errors).toEqual({
      'PortfolioOverviewWebPart permission_denied 403': 1
    })
    // A save the list takes clears the message, and counts nothing more.
    fireEvent.click(button(strings.ColumnFormSaveButtonLabel))
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(screen.queryByText('Du har ikke tilgang til listen')).toBeNull()
    expect(countedTelemetry().errors).toEqual({
      'PortfolioOverviewWebPart permission_denied 403': 1
    })
  })

  it('keeps the title column, and a column the list keeps, from being deleted, saying why (WCAG 3.3.2)', () => {
    renderPanel({ column: existing({ fieldName: 'Title' }) })
    expect(button(strings.ColumnFormDeleteButtonLabel)).toHaveAttribute('aria-disabled', 'true')
    expect(button(strings.ColumnFormDeleteButtonLabel)).toHaveAttribute(
      'title',
      strings.ColumnFormTitleColumnDeleteDisabledReason
    )
    cleanup()
    renderPanel({ column: existing(), list: list({ deleteDisabledReason: () => 'Låst kolonne' }) })
    expect(button(strings.ColumnFormDeleteButtonLabel)).toHaveAttribute('title', 'Låst kolonne')
    // A new column has nothing to delete.
    cleanup()
    renderPanel()
    expect(screen.queryByText(strings.ColumnFormDeleteButtonLabel)).toBeNull()
  })

  it('deletes after the question, and says so when the list kept the column (WCAG 3.3.1)', async () => {
    const panelList = list({
      delete: jest.fn().mockResolvedValueOnce(false).mockResolvedValue(true)
    })
    const { onDeleted } = renderPanel({ column: existing(), list: panelList })
    const confirm = async () => {
      fireEvent.click(button(strings.ColumnFormDeleteButtonLabel))
      const question = await screen.findByText('Kolonnen slettes fra listen.')
      fireEvent.click(
        within(question.closest('[role="dialog"]') as HTMLElement).getByText(
          strings.ColumnFormDeleteConfirmLabel
        )
      )
    }
    await confirm()
    expect(await screen.findByText(strings.ColumnFormDeleteErrorText)).toBeInTheDocument()
    expect(onDeleted).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.queryByText('Kolonnen slettes fra listen.')).toBeNull())
    await confirm()
    await waitFor(() => expect(onDeleted).toHaveBeenCalledWith(7))
  })

  it('refuses a new column on a managed property another column shows, and says which (WCAG 3.3.1)', () => {
    renderPanel({ columns: [projectNumber] })
    fireEvent.change(field(strings.ColumnFormInternalNameLabel), {
      target: { value: 'GtProjectNumber2' }
    })
    fireEvent.change(field(strings.ColumnFormDisplayNameLabel), { target: { value: 'Nummer' } })
    // Search ignores the case of a managed property's name.
    fireEvent.change(field(strings.ColumnFormSearchPropertyLabel), {
      target: { value: 'gtprojectnumberowstext' }
    })
    const message = format(strings.ColumnFormSearchPropertyInUseMessage, 'Prosjektnummer')
    expect(screen.getByText(message)).toBeInTheDocument()
    expect(field(strings.ColumnFormSearchPropertyLabel)).toHaveAttribute('aria-invalid', 'true')
    expect(button(strings.ColumnFormSaveButtonLabel)).toHaveAttribute('aria-disabled', 'true')
    expect(button(strings.ColumnFormSaveButtonLabel)).toHaveAttribute('title', message)
    cleanup()
    // A column deleted since the list was read leaves its property free.
    renderPanel({ columns: [projectNumber], deletedColumnIds: [3] })
    fireEvent.change(field(strings.ColumnFormSearchPropertyLabel), {
      target: { value: 'GtProjectNumberOWSTEXT' }
    })
    expect(screen.queryByText(message)).toBeNull()
  })

  it('suggests the search property from the internal name, where the list knows its managed properties', () => {
    renderPanel({ list: list({ managedProperties: ['GtCostOWSCURR', 'GtCostCenterOWSTEXT'] }) })
    const internalName = field(strings.ColumnFormInternalNameLabel)
    fireEvent.change(internalName, { target: { value: 'GtCost' } })
    fireEvent.blur(internalName)
    expect(field(strings.ColumnFormSearchPropertyLabel)).toHaveValue('GtCostOWSCURR')
  })

  it('closes on cancel', () => {
    const { onDismiss } = renderPanel({ column: existing() })
    fireEvent.click(button(strings.ColumnFormCancelButtonLabel))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
