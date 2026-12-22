// The section's hook reads the setup dialog's context and data, so it is mocked before the
// component is imported; the test controls the items, the selection and, in `mockAdded`, the items
// the project has from an earlier run. The columns are the real ones, so a column that stops
// rendering its text fails here.
const mockOnSelectionChange = jest.fn()
const mockOnSearch = jest.fn()
const mockAdded = { keys: new Set<string>() }
// The table selects and locks by the items it shows, so they are the same objects throughout.
const mockItems = [
  { key: 'a', text: 'Alfa', subText: 'Beskrivelse av Alfa' },
  { key: 'b', text: 'Bravo', subText: 'Beskrivelse av Bravo' }
]
jest.mock('./useContentConfigSection', () => ({
  useContentConfigSection: () => ({
    // The list as `useSectionList` hands it: the rows, the real columns and a closed menu.
    list: {
      items: mockItems,
      columns: jest.requireActual('./useColumns').useColumns(new Set(['a']), mockAdded.keys),
      openMenu: jest.fn(),
      menuProps: { onSort: jest.fn(), onDismiss: jest.fn() }
    },
    selectedItems: [mockItems[0]],
    onSelectionChange: mockOnSelectionChange,
    searchTerm: '',
    onSearch: mockOnSearch,
    selectedCountText: '1 valgt element',
    lockedItems: [mockItems[0]],
    hasAddedItems: mockAdded.keys.size > 0
  })
}))

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import { layOutForTabster } from 'pp365-jest-config/lib/tabsterLayout'
import strings from 'ProjectExtensionsStrings'
import resource from 'SharedResources'
import * as React from 'react'
import { ContentConfigSection } from './ContentConfigSection'

describe('ContentConfigSection', () => {
  beforeEach(() => {
    mockAdded.keys = new Set()
  })

  it('lists the items with their descriptions and content types, the headers opening the column menu', () => {
    render(<ContentConfigSection />)
    expect(screen.getByText('Alfa')).toBeInTheDocument()
    expect(screen.getByText('Beskrivelse av Bravo')).toBeInTheDocument()
    // The content type's name, as the hub's list «Listeinnhold» has it (D79).
    expect(screen.getAllByText(resource.ContentTypes_ListContent_Name)).toHaveLength(2)
    expect(screen.getByRole('button', { name: strings.ContentTypeLabel })).toHaveAttribute(
      'aria-haspopup',
      'menu'
    )
    // Whether the template sets it in Maloppsett, after the description (D80): here neither.
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent)
    expect(headers.indexOf(strings.SetInTemplateLabel)).toBe(
      headers.indexOf(strings.DescriptionLabel) + 1
    )
    expect(screen.getAllByText(strings.NoLabel)).toHaveLength(2)
    expect(screen.queryByText(strings.ContentConfigAddedText)).toBeNull()
    expect(screen.queryByText(strings.ContentConfigAddedInfoText)).toBeNull()
  })

  it('marks the item the project has already, says why it is not selected, and breaks no rule axe can check', async () => {
    mockAdded.keys = new Set(['b'])
    const { container } = render(<ContentConfigSection />)
    expect(screen.getAllByText(strings.ContentConfigAddedText)).toHaveLength(1)
    expect(screen.getByText(strings.ContentConfigAddedInfoText)).toBeInTheDocument()
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('shows the picked item as checked, the one the template requires as unchangeable, and reports a new pick', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    render(<ContentConfigSection />)
    // The first checkbox selects all; the rest are one per row, in row order.
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[1]).toBeChecked()
    expect(checkboxes[1]).toBeDisabled()
    expect(checkboxes[2]).not.toBeChecked()
    await user.click(checkboxes[2])
    expect(mockOnSelectionChange).toHaveBeenLastCalledWith(mockItems)
  })

  it('names its search box, and the lock on an item that cannot be left out (WCAG 1.1.1, 4.1.2)', () => {
    render(<ContentConfigSection />)
    expect(
      screen.getByRole('searchbox', { name: strings.ContentConfigSectionSearchLabel })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: strings.ContentConfigLockedTooltipText })
    ).toBeInTheDocument()
  })

  it('tells how many are selected as a status, not as a button (WCAG 4.1.2, 4.1.3)', async () => {
    const { container } = render(<ContentConfigSection />)
    expect(screen.getByRole('status')).toHaveTextContent('1 valgt element')
    expect(screen.queryByRole('button', { name: '1 valgt element' })).toBeNull()
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('takes Tab from the search box to the first item that can be changed, and the arrows on between the items (Puzzlepart/prosjektportalen365-testing#130)', async () => {
    // Tab landed on «Velg alle» in the list's header, the next Tab left the list, and the items
    // were reached only with the arrows. Alfa is required by the template, so the list starts at
    // Bravo, the first item the user can change.
    const restore = layOutForTabster()
    try {
      const user = userEvent.setup({ pointerEventsCheck: 0 })
      render(<ContentConfigSection />)
      screen.getByRole('searchbox').focus()
      await user.tab()
      expect(screen.getByRole('checkbox', { name: 'Velg Bravo' })).toHaveFocus()
      await user.keyboard(' ')
      expect(mockOnSelectionChange).toHaveBeenLastCalledWith(mockItems)
      // Alfa's check cannot be changed, so the arrows pass over it, to «Velg alle rader».
      await user.keyboard('{ArrowUp}')
      expect(screen.getByRole('checkbox', { name: 'Velg alle rader' })).toHaveFocus()
      await user.keyboard('{ArrowDown}')
      expect(screen.getByRole('checkbox', { name: 'Velg Bravo' })).toHaveFocus()
    } finally {
      restore()
    }
  })

  it('passes what is typed to the search', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    render(<ContentConfigSection />)
    await user.type(screen.getByRole('searchbox'), 'A')
    expect(mockOnSearch).toHaveBeenCalledWith('A')
  })
})
