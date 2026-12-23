import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { TelemetryProvider } from '../../telemetry'
import { countedTelemetry, startTestTelemetry } from '../../telemetry/__fixtures__/testFixtures'
import { IViewFormList, IViewFormPanelProps, IViewFormValues } from './types'
import { ViewFormPanel } from './ViewFormPanel'

/**
 * The shared view panel against a stand-in list: the fields a list adds (the sort order, the
 * default view with its warning while another view is it, the personal view, the data source
 * shown and kept), the search query required and save closed until the view can be saved, the
 * values a save hands the list, a refusal told and counted once with what was typed kept, and the
 * values taken again when the panel gets another view.
 */
const QUERY = 'DepartmentId:{5c7d2f6a-3b1e-4d8c-9a0f-6e2b1c4d7f80} contentclass:STS_Site'

const values = (extra: Partial<IViewFormValues> = {}): IViewFormValues => ({
  title: 'Mine prosjekter',
  searchQuery: QUERY,
  iconName: 'Location',
  sortOrder: 20,
  isDefaultView: false,
  isPersonalView: false,
  ...extra
})

const list = (extra: Partial<IViewFormList> = {}): IViewFormList => ({
  save: jest.fn().mockResolvedValue(undefined),
  searchQueryDescription: 'Spørringen som henter prosjektene.',
  ...extra
})

/** The overview's list: a sort order, the default view and the personal view. */
const overviewList = (isSetElsewhere: boolean, extra: Partial<IViewFormList> = {}) =>
  list({ sortOrder: true, defaultView: { isSetElsewhere }, personalView: true, ...extra })

function renderPanel(props: Partial<IViewFormPanelProps> = {}) {
  const onDismiss = jest.fn()
  const panelProps: IViewFormPanelProps = {
    open: true,
    isEditing: true,
    values: values(),
    list: list(),
    onDismiss,
    ...props
  }
  const view = render(
    <TelemetryProvider component='PortfolioOverviewWebPart'>
      <ViewFormPanel {...panelProps} />
    </TelemetryProvider>
  )
  /** Gives the panel other props, as the list does when another view is edited. */
  const rerender = (next: Partial<IViewFormPanelProps>) =>
    view.rerender(
      <TelemetryProvider component='PortfolioOverviewWebPart'>
        <ViewFormPanel {...panelProps} {...next} />
      </TelemetryProvider>
    )
  return { onDismiss, list: panelProps.list, rerender }
}

const field = (label: string) => screen.getByLabelText(label, { exact: false })
const save = () => screen.getByText(strings.ViewFormSaveButtonLabel).closest('button')

beforeEach(() => startTestTelemetry())

afterEach(async () => {
  cleanup()
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
})

describe('ViewFormPanel', () => {
  it('warns that a default view is set already beside the switch it disables', () => {
    renderPanel({ list: overviewList(true) })
    expect(screen.getByText(strings.ViewFormDefaultViewSetWarningMessage)).toBeInTheDocument()
  })

  it('keeps the default view switch reachable while another view is the default, described by why (WCAG 2.1.1, 3.3.2)', () => {
    // As disabled, the switch was skipped by Tab, and the warning was read only as «Standardvisning
    // gruppe», apart from it.
    renderPanel({ list: overviewList(true) })
    const toggle = screen.getByRole('switch', { name: strings.ViewFormDefaultViewLabel })
    expect(toggle).toBeEnabled()
    expect(toggle).toHaveAttribute('aria-disabled', 'true')
    expect(toggle).toHaveAccessibleDescription(
      expect.stringContaining(strings.ViewFormDefaultViewSetWarningMessage)
    )
    fireEvent.click(toggle)
    expect(toggle).not.toBeChecked()
  })

  it('lets the default view switch change while no other view is the default', () => {
    renderPanel({ list: overviewList(false) })
    const toggle = screen.getByRole('switch', { name: strings.ViewFormDefaultViewLabel })
    expect(toggle).not.toHaveAttribute('aria-disabled')
    fireEvent.click(toggle)
    expect(toggle).toBeChecked()
  })

  it('leaves the warning out for a personal view, whose default view field is hidden (WCAG 4.1.3)', () => {
    renderPanel({ list: overviewList(true), values: values({ isPersonalView: true }) })
    expect(screen.queryByText(strings.ViewFormDefaultViewSetWarningMessage)).toBeNull()
  })

  it("shows only the fields the list has: the overview's sort order and switches, not the data source", () => {
    renderPanel({ list: overviewList(false) })
    expect(field(strings.ViewFormSortOrderLabel)).toHaveValue(20)
    expect(
      screen.getByRole('switch', { name: strings.ViewFormPersonalViewLabel })
    ).toBeInTheDocument()
    expect(screen.queryByText(strings.ViewFormDataSourceCategoryLabel)).toBeNull()
    cleanup()
    renderPanel()
    expect(screen.queryByText(strings.ViewFormSortOrderLabel)).toBeNull()
    expect(screen.queryByRole('switch')).toBeNull()
  })

  it("shows the data source's category and level read-only, saying where they come from (WCAG 2.1.1, 3.3.2)", () => {
    renderPanel({ list: list({ dataSource: { category: 'Leveranser', level: 'Prosjekt' } }) })
    for (const [label, value] of [
      [strings.ViewFormDataSourceCategoryLabel, 'Leveranser'],
      [strings.ViewFormDataSourceLevelLabel, 'Prosjekt']
    ]) {
      const input = field(label)
      expect(input).not.toBeDisabled()
      expect(input).toHaveAttribute('readonly')
      expect(input).toHaveValue(value)
      expect(input).toHaveAccessibleDescription(
        expect.stringContaining(strings.ViewFormReadOnlyFromDataSourceText)
      )
    }
  })

  it('marks the search query as required, as save asks for it (WCAG 3.3.2)', () => {
    renderPanel()
    expect(field(strings.ViewFormSearchQueryLabel)).toBeRequired()
    expect(field(strings.ViewFormSearchQueryLabel)).toHaveAccessibleDescription(
      expect.stringContaining('Spørringen som henter prosjektene.')
    )
  })

  it('keeps save closed, saying what it needs, until the view has a title and a search query of 51 characters (WCAG 3.3.2)', () => {
    // A view saved without a search query has none, and the form failed as it opened to edit it.
    renderPanel({ values: values({ searchQuery: '' }) })
    expect(save()).toHaveAttribute('aria-disabled', 'true')
    expect(save()).toHaveAttribute('title', strings.ViewFormSaveDisabledReason)
    fireEvent.change(field(strings.ViewFormSearchQueryLabel), { target: { value: QUERY } })
    expect(save()).not.toHaveAttribute('aria-disabled', 'true')
    fireEvent.change(field(strings.ViewFormTitleLabel), { target: { value: 'M' } })
    expect(save()).toHaveAttribute('aria-disabled', 'true')
  })

  it('saves the view through the list with what was typed', async () => {
    const { list: panelList } = renderPanel({ isEditing: false })
    fireEvent.change(field(strings.ViewFormTitleLabel), { target: { value: 'Pågående' } })
    fireEvent.change(field(strings.ViewFormIconNameLabel), { target: { value: 'Rocket' } })
    fireEvent.click(save())
    await waitFor(() => expect(panelList.save).toHaveBeenCalled())
    expect(panelList.save).toHaveBeenCalledWith(
      values({ title: 'Pågående', iconName: 'Rocket' }),
      false
    )
  })

  it('says that the view could not be saved when the list refuses it, keeps what was typed, and counts the refusal once by its code (WCAG 3.3.1, 4.1.3)', async () => {
    const panelList = list({
      save: jest
        .fn()
        .mockRejectedValueOnce(Object.assign(new Error('Ingen tilgang'), { status: 403 }))
        .mockResolvedValue(undefined)
    })
    renderPanel({ list: panelList })
    fireEvent.change(field(strings.ViewFormTitleLabel), { target: { value: 'Pågående' } })
    fireEvent.click(save())
    expect(await screen.findByText(strings.ViewFormSaveErrorText)).toBeInTheDocument()
    expect(field(strings.ViewFormTitleLabel)).toHaveValue('Pågående')
    expect(countedTelemetry().errors).toEqual({
      'PortfolioOverviewWebPart permission_denied 403': 1
    })
    // A save the list takes clears the message, and counts nothing more.
    fireEvent.click(save())
    await waitFor(() => expect(screen.queryByText(strings.ViewFormSaveErrorText)).toBeNull())
    expect(countedTelemetry().errors).toEqual({
      'PortfolioOverviewWebPart permission_denied 403': 1
    })
  })

  it('takes the values again, and forgets a refusal, when it gets another view', async () => {
    const panelList = list({ save: jest.fn().mockRejectedValue(new Error('Nei')) })
    const { rerender } = renderPanel({ list: panelList })
    fireEvent.change(field(strings.ViewFormTitleLabel), { target: { value: 'Pågående' } })
    fireEvent.click(save())
    expect(await screen.findByText(strings.ViewFormSaveErrorText)).toBeInTheDocument()
    rerender({ list: panelList, values: values({ title: 'Avsluttede' }) })
    await waitFor(() => expect(field(strings.ViewFormTitleLabel)).toHaveValue('Avsluttede'))
    expect(screen.queryByText(strings.ViewFormSaveErrorText)).toBeNull()
  })

  it('closes on cancel', () => {
    const { onDismiss } = renderPanel()
    fireEvent.click(screen.getByText(strings.ViewFormCancelButtonLabel).closest('button'))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
