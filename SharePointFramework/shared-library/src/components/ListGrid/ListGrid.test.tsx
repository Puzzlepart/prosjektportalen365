import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import { layOutForTabster } from 'pp365-jest-config/lib/tabsterLayout'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { IListColumn } from '../../types'
import { format } from '../../util/format'
import { ListGrid } from './ListGrid'
import { IListGridProps } from './types'

/**
 * The hub's grid as other lists use it (the program administration's): without a selection for a
 * user who may only look, and with a selection its owner keeps, which the grid shows and reports
 * changes to without keeping one of its own. Also what the hub's list hands it from a column's
 * data type: something to show under the column's name, which comes and goes with the column's
 * data while the header keeps its button, and the least width the column's data needs. The hub's
 * own use is covered by `List.test.tsx`.
 */

const ITEMS = [{ Title: 'Alfa' }, { Title: 'Bravo' }, { Title: 'Charlie' }]

const COLUMNS: IListGridProps['columns'] = [
  { key: 'Title', fieldName: 'Title', name: 'Tittel', minWidth: 100 }
]

const TWO_COLUMNS: IListGridProps['columns'] = [
  ...COLUMNS,
  { key: 'Phase', fieldName: 'Phase', name: 'Fase', minWidth: 100 }
]

/** Something under the phase column's name only, as a data type adds to its own columns. */
function phaseAddon(column: IListColumn) {
  return column.key === 'Phase' ? <span>Fr Øk Kv</span> : null
}

const GROUPS = [
  { key: 'hub1', name: 'Hub 1', startIndex: 0, count: 2 },
  { key: 'hub2', name: 'Hub 2', startIndex: 2, count: 1 }
]

function grid(props: Partial<IListGridProps> = {}) {
  return <ListGrid items={ITEMS} columns={COLUMNS} renderCell={(item) => item.Title} {...props} />
}

/** Each row's check is named by its row (#137): «Velg Alfa», «Velg Bravo» and «Velg Charlie». */
const ROW_CHECK_NAMES = ITEMS.map((item) => format(strings.ListSelectNamedRowLabel, item.Title))
const rowChecks = () =>
  screen.queryAllByRole('checkbox', { name: (name) => ROW_CHECK_NAMES.includes(name) })
const checked = () => rowChecks().map((check) => (check as HTMLInputElement).checked)

describe('ListGrid', () => {
  it("names each row's check by the row, by its title or as the caller names it, and «Velg rad» where it has none (Puzzlepart/prosjektportalen365-testing#137)", () => {
    // As «Velg rad» alone, every row's check read the same, and the down arrow told nothing.
    const { rerender } = render(grid({ items: [...ITEMS, { Path: '/uten-tittel' }] }))
    expect(rowChecks()).toHaveLength(3)
    expect(screen.getByRole('checkbox', { name: strings.ListSelectRowLabel })).toBeInTheDocument()
    rerender(grid({ getRowName: (item) => item.Title && `${item.Title} (prosjekt)` }))
    expect(
      screen.getByRole('checkbox', {
        name: format(strings.ListSelectNamedRowLabel, 'Alfa (prosjekt)')
      })
    ).toBeInTheDocument()
  })

  it('offers no selection when selectionMode is none: no checks, and a click on a row selects nothing', () => {
    const onSelectionChange = jest.fn()
    render(grid({ selectionMode: 'none', groups: GROUPS, onSelectionChange }))
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect(screen.getByRole('grid')).not.toHaveAttribute('aria-multiselectable')
    fireEvent.click(screen.getByText('Bravo'))
    expect(onSelectionChange).not.toHaveBeenCalled()
    expect(screen.getByText('Hub 1')).toBeInTheDocument()
    expect(screen.getByText('Charlie')).toBeInTheDocument()
  })

  it('shows the selection it is given and reports a change, keeping none of its own', () => {
    const onSelectionChange = jest.fn()
    const { rerender } = render(grid({ selectedItems: [ITEMS[0]], onSelectionChange }))
    expect(checked()).toEqual([true, false, false])
    // Given, not changed: nothing to report.
    expect(onSelectionChange).not.toHaveBeenCalled()

    fireEvent.click(rowChecks()[2])
    expect(onSelectionChange).toHaveBeenLastCalledWith([ITEMS[0], ITEMS[2]])
    // The grid shows what its owner passes, until the owner passes the change.
    expect(checked()).toEqual([true, false, false])

    // The owner clears it (as the program administration does once projects are added).
    rerender(grid({ selectedItems: [], onSelectionChange }))
    expect(checked()).toEqual([false, false, false])

    fireEvent.click(screen.getByRole('checkbox', { name: strings.ListSelectAllLabel }))
    expect(onSelectionChange).toHaveBeenLastCalledWith(ITEMS)
  })

  it("selects a group's items from the group's check under a given selection", () => {
    const onSelectionChange = jest.fn()
    render(grid({ selectedItems: [], groups: GROUPS, onSelectionChange }))
    fireEvent.click(
      screen.getByRole('checkbox', { name: strings.ListSelectGroupLabel.replace('{0}', 'Hub 1') })
    )
    expect(onSelectionChange).toHaveBeenLastCalledWith([ITEMS[0], ITEMS[1]])
  })

  it('forgets the groups closed by hand when its collapse state key changes', () => {
    const { rerender } = render(grid({ groups: GROUPS }))
    fireEvent.click(screen.getByText('Hub 1'))
    expect(screen.queryByText('Alfa')).not.toBeInTheDocument()
    rerender(grid({ groups: GROUPS }))
    expect(screen.queryByText('Alfa')).not.toBeInTheDocument()
    // The program administration changes this key when its search should reopen groups.
    rerender(grid({ groups: GROUPS, collapseStateKey: 'alfa' }))
    expect(screen.getByText('Alfa')).toBeInTheDocument()
  })

  it('sends a right click on a column header to its own handler, and leaves it to the browser without one', () => {
    const onColumnHeaderClick = jest.fn()
    const { rerender } = render(grid({ onColumnHeaderClick }))
    // Not prevented: the browser's own menu opens, and nothing sorts.
    expect(fireEvent.contextMenu(screen.getByText('Tittel'))).toBe(true)
    expect(onColumnHeaderClick).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Tittel'))
    expect(onColumnHeaderClick).toHaveBeenCalledTimes(1)

    const onColumnHeaderContextMenu = jest.fn()
    rerender(grid({ onColumnHeaderClick, onColumnHeaderContextMenu }))
    expect(fireEvent.contextMenu(screen.getByText('Tittel'))).toBe(false)
    expect(onColumnHeaderContextMenu).toHaveBeenCalledWith(
      COLUMNS[0],
      expect.any(HTMLElement),
      expect.any(Function)
    )
    expect(onColumnHeaderClick).toHaveBeenCalledTimes(1)
  })

  it('leaves a header whose click does nothing a plain column header, not a button that does nothing (WCAG 4.1.2)', async () => {
    // The status report's sections and the dialogs neither sort nor open a menu.
    render(grid({ columns: TWO_COLUMNS, selectionMode: 'none' }))
    const header = screen.getByRole('columnheader', { name: 'Fase' })
    expect(within(header).queryByRole('button')).toBeNull()
    expect(header).not.toHaveAttribute('aria-sort')
    expect(await axeComponent(screen.getByRole('grid'))).toHaveNoViolations()
  })

  it("shows a column's field, or what its onRender gives, when the list has no renderer, and titles text with the whole value", () => {
    const columns: IListGridProps['columns'] = [
      ...COLUMNS,
      { key: 'Status', name: 'Status', minWidth: 100, onRender: (item) => <b>{item.Title} ok</b> }
    ]
    render(<ListGrid items={ITEMS} columns={columns} selectionMode='none' />)
    // A cut-off value shows in full on hover, as the dialogs' and sections' cells did.
    expect(screen.getByText('Bravo').closest('.fui-TableCellLayout')).toHaveAttribute(
      'title',
      'Bravo'
    )
    expect(screen.getByText('Bravo ok').closest('.fui-TableCellLayout')).not.toHaveAttribute(
      'title'
    )
  })

  it("wraps a multiline column's text when asked, and keeps one line otherwise", () => {
    // A note in the status report's sections shows in full; the list pages keep one line.
    const columns = [{ ...COLUMNS[0], isMultiline: true }]
    const cell = () => screen.getByText('Bravo').closest('[role="gridcell"]')
    const { rerender } = render(<ListGrid items={ITEMS} columns={columns} selectionMode='none' />)
    expect(cell().className).not.toMatch(/cellWraps/)
    rerender(<ListGrid items={ITEMS} columns={columns} selectionMode='none' wrapMultiline />)
    expect(cell().className).toMatch(/cellWraps/)
  })

  it("leaves out a list page's margins, and scrolls in its own box, when embedded", () => {
    const { container, rerender } = render(grid())
    expect(container.firstElementChild.className).not.toMatch(/embedded/)
    rerender(grid({ embedded: true }))
    expect(container.firstElementChild.className).toMatch(/embedded/)
  })

  it('leaves the header of a column without a name plain, though the others sort (WCAG 4.1.2)', () => {
    // The project list's logo and menu columns: a header button would have no name.
    const columns = [{ key: 'logo', name: '', minWidth: 48 }, ...COLUMNS]
    render(grid({ columns, onColumnHeaderClick: jest.fn() }))
    const headers = screen.getAllByRole('columnheader')
    expect(within(headers[1]).queryByRole('button')).toBeNull()
    expect(screen.getByRole('button', { name: 'Tittel' })).toBeInTheDocument()
  })

  it('adds its class name to the container', () => {
    const { container } = render(grid({ className: 'programGrid' }))
    expect(container.firstElementChild).toHaveClass('programGrid')
  })

  it('says that a column header opens a menu, marks it for the focus to come back to, and that a group spans its row (WCAG 1.3.1, 2.4.3, 4.1.2)', () => {
    render(grid({ onColumnHeaderClick: jest.fn(), headerOpensMenu: true, groups: GROUPS }))
    const header = screen.getByText('Tittel').closest('[role="button"], button')
    expect(header).toHaveAttribute('aria-haspopup', 'menu')
    // The menu opens from state, with no trigger of Fluent's to give the focus back to.
    expect(header.getAttribute('data-tabster')).toContain('"restorer"')
    // Named by its tooltip, not by a title of the same text as well.
    const all = screen.getByRole('button', { name: strings.ListCollapseAllGroupsLabel })
    expect(all).not.toHaveAttribute('title')
    expect(screen.getByText('Hub 1').closest('[role="gridcell"]')).toHaveAttribute(
      'aria-colspan',
      String(COLUMNS.length + 1)
    )
  })

  it('leaves a header that sorts as a plain button', () => {
    render(grid({ onColumnHeaderClick: jest.fn() }))
    expect(screen.getByText('Tittel').closest('[role="button"], button')).not.toHaveAttribute(
      'aria-haspopup'
    )
  })

  it('marks a header that sorts and has a right-click menu for the focus to come back to, without saying a click opens a menu (WCAG 2.4.3)', () => {
    render(grid({ onColumnHeaderClick: jest.fn(), onColumnHeaderContextMenu: jest.fn() }))
    const header = screen.getByText('Tittel').closest('[role="button"], button')
    expect(header).not.toHaveAttribute('aria-haspopup')
    expect(header.getAttribute('data-tabster')).toContain('"restorer"')
  })

  it("hands the column menu the keyboard's way to resize the column, its handle named in the page's language (WCAG 2.1.1)", () => {
    // Only a drag on the header's edge changed a column's width, and Fluent names the handle
    // «Resize column» and its value «… pixels», in English.
    const onColumnHeaderClick = jest.fn()
    render(grid({ onColumnHeaderClick, headerOpensMenu: true }))
    fireEvent.click(screen.getByText('Tittel'))
    const resizeColumn = onColumnHeaderClick.mock.calls[0][2]
    const handle = document.querySelector<HTMLElement>('.fui-TableResizeHandle')
    // SharedLibraryStrings' Aria.ColumnResizeHandleLabel and Aria.ColumnWidthValueText, shared
    // with the dynamic list's table (nameColumnResizeHandle).
    expect(handle).toHaveAttribute('aria-label', 'Bredde på kolonnen Tittel')
    expect(handle).toHaveAttribute('aria-valuetext', '100 piksler')
    // As the menu item's click does: the focus goes to the handle, and the arrow keys resize.
    act(() =>
      resizeColumn({ preventDefault: jest.fn(), nativeEvent: { stopPropagation: jest.fn() } })
    )
    expect(handle).toHaveFocus()
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    expect(handle).toHaveAttribute('aria-valuetext', '120 piksler')
  })

  it("gives a cell's content its column's whole width, so tags behind +n come back as it widens", () => {
    // Fluent sizes a cell's content by what it shows, and the tags' Overflow measures that box.
    render(grid())
    expect(screen.getByText('Bravo').closest('.fui-TableCellLayout__content').className).toMatch(
      /cellContent/
    )
  })

  it("shows what a column adds under its name beside the header's button, hidden from assistive technology and outside the button's name and click (WCAG 2.5.3, 4.1.2)", async () => {
    const onColumnHeaderClick = jest.fn()
    render(grid({ columns: TWO_COLUMNS, onColumnHeaderClick, renderHeaderAddon: phaseAddon }))
    const header = screen.getByRole('columnheader', { name: 'Fase' })
    const button = within(header).getByRole('button', { name: 'Fase' })
    const addon = screen.getByText('Fr Øk Kv')
    // In the header cell beside its button, so not part of the button's name, ellipsis or click.
    expect(addon.closest('[aria-hidden="true"]').parentElement).toBe(header)
    expect(button).not.toContainElement(addon)
    expect(header.className).toMatch(/headerCellStacked/)
    fireEvent.click(addon)
    expect(onColumnHeaderClick).not.toHaveBeenCalled()
    fireEvent.click(button)
    expect(onColumnHeaderClick).toHaveBeenCalledWith(TWO_COLUMNS[1], button, expect.any(Function))
    // The header beside it, with nothing to add, is as it was: its button and its resize handle.
    const title = screen.getByRole('columnheader', { name: 'Tittel' })
    expect(title.className).not.toMatch(/headerCellStacked/)
    expect(title.children).toHaveLength(2)
    expect(await axeComponent(header)).toHaveNoViolations()
  })

  it("marks the column the rows are grouped by in its header, described for a screen reader and keeping the header's name (WCAG 1.3.1, 2.5.3)", async () => {
    const { rerender } = render(
      grid({
        columns: TWO_COLUMNS,
        groups: GROUPS,
        groupedBy: 'Phase',
        onColumnHeaderClick: jest.fn()
      })
    )
    const phase = within(screen.getByRole('columnheader', { name: 'Fase' })).getByRole('button', {
      name: 'Fase'
    })
    expect(phase).toHaveAccessibleDescription(strings.ListGroupedByColumnDescription)
    // The name in a tag, the grouping's icon before it.
    const tag = phase.querySelector('.fui-Tag')
    expect(tag).toHaveTextContent('Fase')
    expect(tag.querySelector('.fui-Tag__icon svg')).not.toBeNull()
    const title = within(screen.getByRole('columnheader', { name: 'Tittel' })).getByRole('button')
    expect(title).not.toHaveAccessibleDescription()
    expect(title.querySelector('.fui-Tag')).toBeNull()
    expect(await axeComponent(screen.getByRole('grid'))).toHaveNoViolations()
    // Grouped no more, or by something that is no column: no header is marked.
    rerender(grid({ columns: TWO_COLUMNS, onColumnHeaderClick: jest.fn() }))
    expect(document.querySelector('.fui-Tag')).toBeNull()
    expect(screen.getByRole('button', { name: 'Fase' })).not.toHaveAccessibleDescription()
  })

  it('leaves every header as it was when no column adds anything', () => {
    // false renders nothing, as `hasData && <Legend />` gives without data.
    const { container } = render(grid({ columns: TWO_COLUMNS, renderHeaderAddon: () => false }))
    expect(container.querySelector('[class*="headerCellStacked"]')).toBeNull()
    expect(container.querySelector('[class*="headerAddon"]')).toBeNull()
    expect(screen.getByRole('columnheader', { name: 'Fase' }).children).toHaveLength(2)
  })

  it("keeps a header's button, and the focus on it, when the column's addon comes or goes", () => {
    // The overview's data reaches a column after the first render, under the same key, and a
    // failed fetch takes it away again; a header the user is on must stay the same element.
    let legend: React.ReactNode = null
    const renderHeaderAddon = (column: IListColumn) => (column.key === 'Phase' ? legend : null)
    const props = { columns: TWO_COLUMNS, renderHeaderAddon, onColumnHeaderClick: jest.fn() }
    const { rerender } = render(grid(props))
    const button = screen.getByRole('button', { name: 'Fase' })
    act(() => button.focus())
    expect(button).toHaveFocus()

    legend = <span>Fr Øk Kv</span>
    rerender(grid(props))
    expect(screen.getByText('Fr Øk Kv')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Fase' })).toBe(button)
    expect(button).toHaveFocus()

    legend = null
    rerender(grid(props))
    expect(screen.queryByText('Fr Øk Kv')).toBeNull()
    expect(screen.getByRole('button', { name: 'Fase' })).toBe(button)
    expect(button).toHaveFocus()
  })

  it('keeps a width the user set when the list builds the same columns anew', () => {
    // The project list builds its columns on every render.
    const onColumnHeaderClick = jest.fn()
    const columns = () => [{ ...COLUMNS[0] }, { ...TWO_COLUMNS[1] }]
    const { rerender } = render(grid({ columns: columns(), onColumnHeaderClick }))
    fireEvent.click(screen.getByText('Tittel'))
    const resizeColumn = onColumnHeaderClick.mock.calls[0][2]
    const handle = () => document.querySelector<HTMLElement>('.fui-TableResizeHandle')
    act(() =>
      resizeColumn({ preventDefault: jest.fn(), nativeEvent: { stopPropagation: jest.fn() } })
    )
    fireEvent.keyDown(handle(), { key: 'ArrowRight' })
    expect(handle()).toHaveAttribute('aria-valuetext', '120 piksler')
    rerender(grid({ columns: columns(), onColumnHeaderClick }))
    expect(handle()).toHaveAttribute('aria-valuetext', '120 piksler')
  })

  it('keeps a column at least as wide as its data needs, also when the data comes later to the same columns', () => {
    // The overview puts a column's data on the column object and keeps the columns array, so the
    // width the data needs changes while the columns and the function stay the same.
    const columns: IListGridProps['columns'] = [{ ...COLUMNS[0], maxWidth: 180 }]
    let needed: number | undefined
    const getColumnMinWidth = () => needed
    const onColumnHeaderClick = jest.fn()
    const props = { columns, getColumnMinWidth, onColumnHeaderClick }
    const { rerender } = render(grid(props))
    const handle = () => document.querySelector<HTMLElement>('.fui-TableResizeHandle')
    expect(handle()).toHaveAttribute('aria-valuetext', '180 piksler')

    needed = 226
    rerender(grid(props))
    // Not its preferred 180, which Fluent would take as is for a column it already sizes.
    expect(handle()).toHaveAttribute('aria-valuetext', '226 piksler')
    // Nor narrower from the keyboard, through the column menu.
    fireEvent.click(screen.getByText('Tittel'))
    const resizeColumn = onColumnHeaderClick.mock.calls[0][2]
    act(() =>
      resizeColumn({ preventDefault: jest.fn(), nativeEvent: { stopPropagation: jest.fn() } })
    )
    fireEvent.keyDown(handle(), { key: 'ArrowLeft' })
    expect(handle()).toHaveAttribute('aria-valuetext', '226 piksler')
  })
  describe('as a picker (the document template dialog, the project setup)', () => {
    const rowName = (title: string) => format(strings.ListSelectNamedRowLabel, title)

    it('holds one row in a single selection, by a square check as every list has, and clears it when the row is toggled again', () => {
      const onSelectionChange = jest.fn()
      const props = { selectionMode: 'single' as const, onSelectionChange }
      const { rerender } = render(grid({ ...props, selectedItems: [] }))
      expect(screen.getByRole('grid')).not.toHaveAttribute('aria-multiselectable')
      // No «Velg alle»: one row at a time. A check per row, no radio.
      expect(screen.queryByRole('checkbox', { name: strings.ListSelectAllLabel })).toBeNull()
      expect(screen.getAllByRole('checkbox')).toHaveLength(3)
      expect(screen.queryAllByRole('radio')).toHaveLength(0)
      fireEvent.click(screen.getByText('Bravo'))
      expect(onSelectionChange).toHaveBeenLastCalledWith([ITEMS[1]])
      rerender(grid({ ...props, selectedItems: [ITEMS[1]] }))
      expect(screen.getByRole('checkbox', { name: rowName('Bravo') })).toBeChecked()
      fireEvent.click(screen.getByText('Charlie'))
      expect(onSelectionChange).toHaveBeenLastCalledWith([ITEMS[2]])
      // A list that picks a target lets the user change their mind.
      fireEvent.click(screen.getByRole('checkbox', { name: rowName('Bravo') }))
      expect(onSelectionChange).toHaveBeenLastCalledWith([])
    })

    it('keeps a locked row selected, its check disabled, whatever its toggle or selecting and clearing all do', () => {
      const onSelectionChange = jest.fn()
      const props = { lockedItems: [ITEMS[1]], onSelectionChange }
      const { rerender } = render(grid({ ...props, selectedItems: [ITEMS[1]] }))
      const bravo = screen.getByRole('checkbox', { name: rowName('Bravo') })
      expect(bravo).toBeChecked()
      expect(bravo).toBeDisabled()
      fireEvent.click(screen.getByText('Bravo'))
      expect(onSelectionChange).not.toHaveBeenCalled()
      const all = screen.getByRole('checkbox', { name: strings.ListSelectAllLabel })
      fireEvent.click(all)
      expect(onSelectionChange).toHaveBeenLastCalledWith(ITEMS)
      rerender(grid({ ...props, selectedItems: ITEMS }))
      fireEvent.click(screen.getByRole('checkbox', { name: strings.ListSelectAllLabel }))
      expect(onSelectionChange).toHaveBeenLastCalledWith([ITEMS[1]])
    })

    it("keeps a moved row's element, and the focus on its check, when the rows have ids", () => {
      // The project setup's sections rank a selected item first: the focus went with it in
      // Fluent's DataGrid, and stayed on the place, on another item, while rows were keyed by
      // their position.
      const getRowId = (item: Record<string, any>) => item.Title
      const { rerender } = render(grid({ getRowId }))
      const bravo = screen.getByRole('checkbox', { name: rowName('Bravo') })
      act(() => bravo.focus())
      rerender(grid({ getRowId, items: [ITEMS[1], ITEMS[0], ITEMS[2]] }))
      expect(screen.getByRole('checkbox', { name: rowName('Bravo') })).toBe(bravo)
      expect(bravo).toHaveFocus()
    })

    it('invokes a row on double-click', () => {
      const onRowDoubleClick = jest.fn()
      render(grid({ onRowDoubleClick }))
      fireEvent.doubleClick(screen.getByText('Charlie'))
      expect(onRowDoubleClick).toHaveBeenCalledWith(ITEMS[2])
    })

    it('shows its empty content in place of an empty table', () => {
      const { rerender } = render(grid({ items: [], emptyContent: <p>Ingen maler</p> }))
      expect(screen.getByText('Ingen maler')).toBeInTheDocument()
      expect(screen.queryByRole('grid')).toBeNull()
      rerender(grid({ items: [], emptyContent: <p>Ingen maler</p>, loading: true }))
      expect(screen.getByRole('grid')).toHaveAttribute('aria-busy', 'true')
    })

    it('breaks no rule axe can check, as a single selection and with a locked row', async () => {
      const { rerender } = render(grid({ selectionMode: 'single', selectedItems: [ITEMS[0]] }))
      expect(await axeComponent(screen.getByRole('grid'))).toHaveNoViolations()
      rerender(grid({ selectedItems: [ITEMS[1]], lockedItems: [ITEMS[1]] }))
      expect(await axeComponent(screen.getByRole('grid'))).toHaveNoViolations()
    })

    describe('from the keyboard (Puzzlepart/prosjektportalen365-testing#130)', () => {
      let restore: () => void
      beforeEach(() => {
        restore = layOutForTabster()
      })
      afterEach(() => restore())

      const setupUser = () => userEvent.setup({ pointerEventsCheck: 0 })

      /** The table between a search box and a button, as the project setup's sections have it. */
      const renderBetween = (props: Partial<IListGridProps> = {}) =>
        render(
          <>
            <input type='search' aria-label='Søk' />
            {grid({ enterAtFirstRow: true, ...props })}
            <button>Etter</button>
          </>
        )

      it('enters the table with Tab at the first row, not at «Velg alle», and leaves it with the next Tab', async () => {
        // Tab from the search box landed on the header's «Velg alle», the next Tab left the table,
        // and the rows were reached only with the arrows, down through the column headers.
        const user = setupUser()
        renderBetween()
        screen.getByRole('searchbox', { name: 'Søk' }).focus()
        await user.tab()
        expect(screen.getByRole('checkbox', { name: rowName('Alfa') })).toHaveFocus()
        await user.tab()
        expect(screen.getByRole('button', { name: 'Etter' })).toHaveFocus()
      })

      it('passes over the rows that stay selected, selects with Space, moves between the rows with the arrows, and comes back where it left', async () => {
        const user = setupUser()
        const onSelectionChange = jest.fn()
        renderBetween({ selectedItems: [ITEMS[0]], lockedItems: [ITEMS[0]], onSelectionChange })
        screen.getByRole('searchbox', { name: 'Søk' }).focus()
        await user.tab()
        // Alfa stays selected (a template requires it): the first row to change is Bravo.
        expect(screen.getByRole('checkbox', { name: rowName('Bravo') })).toHaveFocus()
        await user.keyboard(' ')
        expect(onSelectionChange).toHaveBeenLastCalledWith([ITEMS[0], ITEMS[1]])
        await user.keyboard('{ArrowDown}')
        expect(screen.getByRole('checkbox', { name: rowName('Charlie') })).toHaveFocus()
        await user.keyboard('{ArrowUp}')
        expect(screen.getByRole('checkbox', { name: rowName('Bravo') })).toHaveFocus()
        await user.tab()
        expect(screen.getByRole('button', { name: 'Etter' })).toHaveFocus()
        await user.tab({ shift: true })
        expect(screen.getByRole('checkbox', { name: rowName('Bravo') })).toHaveFocus()
      })

      it('selects a single selection with Space on its check, and clears it with Space again', async () => {
        const user = setupUser()
        const onSelectionChange = jest.fn()
        const { rerender } = renderBetween({
          selectionMode: 'single',
          selectedItems: [],
          onSelectionChange
        })
        screen.getByRole('searchbox', { name: 'Søk' }).focus()
        await user.tab()
        expect(screen.getByRole('checkbox', { name: rowName('Alfa') })).toHaveFocus()
        await user.keyboard(' ')
        expect(onSelectionChange).toHaveBeenLastCalledWith([ITEMS[0]])
        rerender(
          <>
            <input type='search' aria-label='Søk' />
            {grid({
              enterAtFirstRow: true,
              selectionMode: 'single',
              selectedItems: [ITEMS[0]],
              onSelectionChange
            })}
            <button>Etter</button>
          </>
        )
        await user.keyboard(' ')
        expect(onSelectionChange).toHaveBeenLastCalledWith([])
      })
    })
  })
})
