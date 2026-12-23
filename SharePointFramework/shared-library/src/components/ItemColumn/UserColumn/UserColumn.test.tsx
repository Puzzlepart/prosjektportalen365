import { render, screen } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import * as React from 'react'
import { UserColumn } from '.'

/**
 * The person cell: one person as their picture beside their name, several as pictures named by
 * the people in them. A picture beside the name says nothing the name does not, so it is hidden
 * from screen readers, which would otherwise read the name twice.
 */
const column = (fieldName: string) => ({ key: fieldName, fieldName, name: 'Prosjektleder' }) as any

describe('UserColumn', () => {
  it('reads one person by their name once, their picture beside it hidden (WCAG 1.1.1)', async () => {
    const { container, rerender } = render(
      <UserColumn
        columnValue='kari@contoso.no | Kari Nordmann'
        column={column('GtProjectManagerOWSUSER')}
      />
    )
    expect(screen.getByText('Kari Nordmann')).toBeInTheDocument()
    expect(screen.queryByRole('img')).toBeNull()
    expect(await axeComponent(container)).toHaveNoViolations()
    rerender(<UserColumn columnValue='Ola Nordmann' column={column('GtProjectOwner')} />)
    expect(screen.getByText('Ola Nordmann')).toBeInTheDocument()
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('names each of several people by their picture', async () => {
    const { container } = render(
      <UserColumn columnValue='Kari Nordmann;Ola Nordmann' column={column('GtProjectTeam')} />
    )
    expect(screen.getByRole('img', { name: 'Kari Nordmann' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Ola Nordmann' })).toBeInTheDocument()
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('makes a person search gives an e-mail address for a button that opens their card, fetching nothing as the list shows them', () => {
    const fetchMock = jest.fn()
    global.fetch = fetchMock as any
    const { unmount } = render(
      <UserColumn
        columnValue='kari@contoso.no | Kari Nordmann'
        column={column('GtProjectManagerOWSUSER')}
      />
    )
    expect(screen.getByRole('button', { name: 'Kari Nordmann' })).toHaveAttribute(
      'aria-haspopup',
      'dialog'
    )
    unmount()
    render(
      <UserColumn
        columnValue='kari@contoso.no | Kari Nordmann;ola@contoso.no | Ola Nordmann'
        column={column('GtProjectTeamOWSUSER')}
      />
    )
    // Several people by their initials, each a button named by the tooltip with their name.
    for (const name of ['Kari Nordmann', 'Ola Nordmann']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-haspopup', 'dialog')
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("finds the address for a column of names among the row's people from search, and shows the person's small picture, loaded lazily", () => {
    const fetchMock = jest.fn()
    global.fetch = fetchMock as any
    const manager = {
      key: 'GtProjectManager',
      fieldName: 'RefinableString51',
      internalName: 'GtProjectManager',
      dataType: 'user',
      name: 'Prosjektleder'
    } as any
    const { container } = render(
      <UserColumn
        columnValue='Kari Nordmann'
        column={manager}
        item={{
          RefinableString51: 'Kari Nordmann',
          GtProjectManagerOWSUSER:
            'kari@contoso.no | Kari Nordmann | 693A30232E i:0#.f|membership|kari@contoso.no'
        }}
      />
    )
    expect(screen.getByRole('button', { name: 'Kari Nordmann' })).toHaveAttribute(
      'aria-haspopup',
      'dialog'
    )
    // The small picture, fetched by the browser for the rows that show, after the list.
    const picture = container.querySelector('img')
    expect(picture).toHaveAttribute(
      'src',
      '/_layouts/15/userphoto.aspx?size=S&accountname=kari@contoso.no'
    )
    expect(picture).toHaveAttribute('loading', 'lazy')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('lets the keyboard reach each of several people, whose names show only in a tooltip (WCAG 2.1.1)', () => {
    render(<UserColumn columnValue='Kari Nordmann;Ola Nordmann' column={column('GtProjectTeam')} />)
    for (const name of ['Kari Nordmann', 'Ola Nordmann']) {
      const person = screen.getByRole('img', { name })
      // The tooltip shows on focus; a title as well showed the browser's own beside it.
      expect(person).toHaveAttribute('tabindex', '0')
      expect(person).not.toHaveAttribute('title')
    }
  })
})
