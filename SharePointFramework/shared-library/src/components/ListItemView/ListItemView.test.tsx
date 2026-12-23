import { render, screen, within } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { NAVIGATION_FOCUS_ATTRIBUTE } from '../../util/useNavigationFocus'
import { ListItemView } from '.'

/**
 * One item of a list on its own, as the dynamic list shows it in single mode and when an item is
 * opened from the list: the title a heading under the web part's, the fields named in pairs, the
 * element an opened item takes the focus on, and the message without an item. How the list opens
 * an item and gives the focus to it is tested with the list.
 */
const columns = [
  { key: 'Title', fieldName: 'Title', name: 'Tittel', minWidth: 100 },
  { key: 'GtStatus', fieldName: 'GtStatus', name: 'Status', minWidth: 100 },
  { key: 'GtOwner', fieldName: 'GtOwner', name: 'Eier', minWidth: 100 }
]
const item = { Id: 4, Title: 'Design av bane', GtStatus: 'Pågår' }

describe('ListItemView', () => {
  it('heads the item with its title under the web part, and names each field over its value (WCAG 1.3.1)', async () => {
    const { container } = render(<ListItemView item={item} columns={columns} />)
    const heading = screen.getByRole('heading', { level: 3, name: 'Design av bane' })
    const names = Array.from(container.querySelectorAll('dl > div > dt'))
    expect(names.map((name) => name.textContent)).toEqual(['Tittel', 'Status', 'Eier'])
    expect(names.map((name) => name.nextElementSibling.tagName)).toEqual(['DD', 'DD', 'DD'])
    expect(screen.getByText('Status').nextElementSibling).toHaveTextContent('Pågår')
    // A field without a value says so, where an empty cell would say nothing.
    expect(screen.getByText('Eier').nextElementSibling).toHaveTextContent('-')
    expect(heading).toHaveAttribute(NAVIGATION_FOCUS_ATTRIBUTE)
    expect(heading).toHaveAttribute('tabindex', '-1')
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('takes the title from the file name, and says when the item has none', () => {
    const { rerender } = render(
      <ListItemView item={{ Id: 7, FileLeafRef: 'Plan.docx' }} columns={columns} />
    )
    expect(screen.getByRole('heading', { level: 3, name: 'Plan.docx' })).toBeInTheDocument()
    rerender(<ListItemView item={{ Id: 8 }} columns={columns} />)
    expect(
      screen.getByRole('heading', { level: 3, name: strings.ListItemUntitled })
    ).toBeInTheDocument()
  })

  it('gives the fields the focus of an opened item when it has no title to show', () => {
    const { container } = render(<ListItemView item={item} columns={columns} showTitle={false} />)
    expect(screen.queryByRole('heading')).toBeNull()
    const fields = container.querySelector('dl')
    expect(fields).toHaveAttribute(NAVIGATION_FOCUS_ATTRIBUTE)
    expect(fields).toHaveAttribute('tabindex', '-1')
    expect(within(fields).getByText('Design av bane')).toBeInTheDocument()
  })

  it('keeps the line breaks of a long text, which the stylesheet shows', () => {
    const text = '1. Kjøpe anlegget.\n2. Leie anlegget.'
    render(<ListItemView item={{ Id: 9, Title: 'Solceller', GtStatus: text }} columns={columns} />)
    expect(screen.getByText('Status').nextElementSibling.textContent).toBe(text)
  })

  it('says there is no item to show', () => {
    render(<ListItemView columns={columns} />)
    expect(screen.getByText(strings.ListItemNotFoundTitle)).toBeInTheDocument()
    expect(screen.getByText(strings.ListItemNotFoundText)).toBeInTheDocument()
    expect(screen.queryByRole('heading')).toBeNull()
  })
})
