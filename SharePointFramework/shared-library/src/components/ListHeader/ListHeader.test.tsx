import { render, screen } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { ListMenuItem } from '../Toolbar'
import { ListHeader } from './ListHeader'
import { IListHeaderProps } from './types'

/**
 * The command bar over every list (the hub's lists, the dynamic list): the title as the web part's
 * heading, the search box named by what it searches (WCAG 2.5.3), the toolbar, an error in place of
 * the search box and the toolbar, the title alone when the commands are left out, a placeholder
 * for the title while the list loads that screen readers skip, and the bar kept at the top only
 * when asked.
 */
function header(props: Partial<IListHeaderProps> = {}) {
  return render(
    <ListHeader
      title='Risikoer'
      searchBox={{ placeholder: 'Søk i risikoer...' }}
      menuItems={[new ListMenuItem('Nytt element')]}
      {...props}
    />
  )
}

describe('ListHeader', () => {
  it('shows the title, the search box named by what it searches, and the toolbar', async () => {
    const { container } = header()
    expect(screen.getByRole('heading', { level: 2, name: /Risikoer/ })).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Søk i risikoer...' })).toBeInTheDocument()
    expect(screen.getByText('Nytt element')).toBeInTheDocument()
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('names the search box by its label when it has one, and by the fallback text without either', () => {
    const { unmount } = header({
      searchBox: { placeholder: 'Søk i risikoer...', 'aria-label': 'Søk' }
    })
    expect(screen.getByRole('searchbox', { name: 'Søk' })).toBeInTheDocument()
    unmount()
    header({ searchBox: {} })
    expect(
      screen.getByRole('searchbox', { name: strings.ListSearchBoxPlaceholder })
    ).toBeInTheDocument()
  })

  it('has no search box without one, or when it is hidden', () => {
    const { unmount } = header({ searchBox: undefined })
    expect(screen.queryByRole('searchbox')).toBeNull()
    unmount()
    header({ searchBox: { placeholder: 'Søk i risikoer...', hidden: true } })
    expect(screen.queryByRole('searchbox')).toBeNull()
  })

  it('shows an error in place of the search box and the toolbar', () => {
    header({ error: new Error('Kilden svarte ikke') })
    expect(screen.getByText(strings.ListErrorTitle)).toBeInTheDocument()
    expect(screen.getByText('Kilden svarte ikke')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(screen.queryByText('Nytt element')).toBeNull()
  })

  it('keeps the title and leaves out the search box and the toolbar when the commands are left out', () => {
    header({ hideCommands: true })
    expect(screen.getByRole('heading', { level: 2, name: /Risikoer/ })).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(screen.queryByText('Nytt element')).toBeNull()
  })

  it('shows a placeholder for the title while the list loads, which screen readers skip', () => {
    const { container } = header({ titleLoading: true })
    expect(screen.queryByRole('heading')).toBeNull()
    expect(container.querySelector('.fui-Skeleton')).toHaveAttribute('aria-hidden', 'true')
  })

  it('keeps a toolbar with nothing that shrinks whole, and lets one with a shrinking selector give way', () => {
    // A toolbar without a search box or a shrinking selector wraps its buttons at any width: in
    // the header it started from its narrowest width and wrapped while the search box kept its
    // 180 pixels (the dynamic list's, seen in the browser on 2026-12-08).
    const { container, unmount } = header()
    expect(container.querySelector('[class*="commands"]').className).toMatch(/wholeToolbar/)
    unmount()
    const withSelector = header({
      menuItems: [new ListMenuItem('Alle prosjekter').makeShrinkable()]
    })
    expect(withSelector.container.querySelector('[class*="commands"]').className).not.toMatch(
      /wholeToolbar/
    )
  })

  it('keeps the command bar at the top only when asked', () => {
    const { container, unmount } = header()
    expect(container.firstElementChild.className).not.toMatch(/pinned/)
    unmount()
    const pinned = header({ pinned: true })
    expect(pinned.container.firstElementChild.className).toMatch(/pinned/)
  })

  it('sits flush with the web part only when embedded', () => {
    const { container, unmount } = header()
    expect(container.firstElementChild.className).not.toMatch(/embedded/)
    unmount()
    const embedded = header({ embedded: true })
    expect(embedded.container.firstElementChild.className).toMatch(/embedded/)
  })
})
