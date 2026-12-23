import { render, screen } from '@testing-library/react'
import * as React from 'react'
import {
  IListLocation,
  INavigationFocusOptions,
  NAVIGATION_FOCUS_ATTRIBUTE,
  NAVIGATION_KEY_ATTRIBUTE,
  useNavigationFocus
} from './useNavigationFocus'

/**
 * The focus when a list moves to another view (WCAG 2.4.3): the link that opened an item or a
 * folder leaves the page with the view, and without a place to go the focus fell to the page's
 * start. How the dynamic list opens items and folders is tested with it.
 */

/** A list that shows an open item in its place, or its rows under a folder trail. */
const List: React.FC<{ location: IListLocation }> = ({ location }) => {
  const container = React.useRef<HTMLDivElement>(null)
  useNavigationFocus(location, container)
  const folder = location.folderPath ?? ''
  return (
    <div ref={container}>
      {location.isItemOpen ? (
        <h3 {...{ [NAVIGATION_FOCUS_ATTRIBUTE]: true }} tabIndex={-1}>
          Design av bane
        </h3>
      ) : (
        <>
          <nav aria-label='Mappenavigasjon'>
            <button>Dokumenter</button>
            {folder && <button aria-current='page'>{folder.split('/').pop()}</button>}
          </nav>
          <button {...{ [NAVIGATION_KEY_ATTRIBUTE]: '4' }}>Design av bane</button>
          <button {...{ [NAVIGATION_KEY_ATTRIBUTE]: 'Kontrakter' }}>Kontrakter</button>
        </>
      )}
    </div>
  )
}

describe('useNavigationFocus', () => {
  it('gives an opened item the focus on its heading, and its link the focus back after', () => {
    const { rerender } = render(<List location={{ isItemOpen: false }} />)
    rerender(<List location={{ isItemOpen: true, itemKey: '4' }} />)
    expect(screen.getByRole('heading', { name: 'Design av bane' })).toHaveFocus()
    rerender(<List location={{ isItemOpen: false, itemKey: '4' }} />)
    expect(screen.getByRole('button', { name: 'Design av bane' })).toHaveFocus()
  })

  it('gives an opened folder the focus on the trail, and the folder left its link going up', () => {
    const { container, rerender } = render(<List location={{ isItemOpen: false }} />)
    const current = () => container.querySelector('nav [aria-current="page"]')
    rerender(<List location={{ isItemOpen: false, folderPath: 'Kontrakter' }} />)
    expect(current()).toHaveTextContent('Kontrakter')
    expect(current()).toHaveFocus()
    rerender(<List location={{ isItemOpen: false, folderPath: 'Kontrakter/Avtaler' }} />)
    expect(current()).toHaveTextContent('Avtaler')
    expect(current()).toHaveFocus()
    // Up two levels at once, to the root: the folder left there is the first below it.
    rerender(<List location={{ isItemOpen: false, folderPath: '' }} />)
    expect(container.querySelector(`[${NAVIGATION_KEY_ATTRIBUTE}="Kontrakter"]`)).toHaveFocus()
  })

  it('leaves the focus where it is while the list stays where it is', () => {
    const { rerender } = render(<List location={{ isItemOpen: false, folderPath: 'Kontrakter' }} />)
    const row = screen.getByRole('button', { name: 'Design av bane' })
    row.focus()
    rerender(<List location={{ isItemOpen: false, folderPath: 'Kontrakter', itemKey: '4' }} />)
    expect(row).toHaveFocus()
  })

  describe('only when the change took the focus away (the idea module)', () => {
    /**
     * A module with a menu that stays beside its views, a start page of cards above them, and an
     * item open in a view's place.
     */
    const Module: React.FC<{ location: IListLocation; options?: INavigationFocusOptions }> = ({
      location,
      options = {
        onlyWhenLost: true,
        folderFocusSelector: `nav [aria-current="page"], [${NAVIGATION_FOCUS_ATTRIBUTE}]`
      }
    }) => {
      const container = React.useRef<HTMLDivElement>(null)
      useNavigationFocus(location, container, options)
      const view = location.folderPath ?? ''
      // Each page in its own element, as the module's are its own components: React would reuse
      // a link in the same place for the next page's, and the focus would stay on it.
      if (!view) {
        return (
          <div ref={container}>
            <section key='start'>
              <h2 {...{ [NAVIGATION_FOCUS_ATTRIBUTE]: true }} tabIndex={-1}>
                Velkommen
              </h2>
              <a href='#view=all' {...{ [NAVIGATION_KEY_ATTRIBUTE]: 'all' }}>
                Alle ideer
              </a>
            </section>
          </div>
        )
      }
      return (
        <div ref={container}>
          <section key='view'>
            <nav aria-label='Meny'>
              <a href='#'>Start</a>
              <a href='#view=all' aria-current={location.isItemOpen ? undefined : 'page'}>
                Alle ideer
              </a>
              <a href='#view=all&ideaId=4'>Idé fire</a>
            </nav>
            {location.isItemOpen ? (
              <h2 {...{ [NAVIGATION_FOCUS_ATTRIBUTE]: true }} tabIndex={-1}>
                Idé fire
              </h2>
            ) : (
              <a href='#view=all&ideaId=4' {...{ [NAVIGATION_KEY_ATTRIBUTE]: '4' }}>
                Idé fire i tabellen
              </a>
            )}
          </section>
        </div>
      )
    }

    it('leaves the focus alone as the module settles where it is, the page just loaded', () => {
      const { rerender } = render(<Module location={{ isItemOpen: false }} />)
      rerender(<Module location={{ isItemOpen: false, folderPath: 'all' }} />)
      expect(document.body).toHaveFocus()
    })

    it("gives the focus to the menu's current view when the card that opened it left the page", () => {
      const { rerender } = render(<Module location={{ isItemOpen: false }} />)
      screen.getByRole('link', { name: 'Alle ideer' }).focus()
      rerender(<Module location={{ isItemOpen: false, folderPath: 'all' }} />)
      expect(screen.getByRole('link', { name: 'Alle ideer' })).toHaveAttribute(
        'aria-current',
        'page'
      )
      expect(screen.getByRole('link', { name: 'Alle ideer' })).toHaveFocus()
    })

    it("gives an idea opened from the table its heading, and the table's link the focus back", () => {
      const { rerender } = render(<Module location={{ isItemOpen: false, folderPath: 'all' }} />)
      screen.getByRole('link', { name: 'Idé fire i tabellen' }).focus()
      rerender(<Module location={{ isItemOpen: true, itemKey: '4', folderPath: 'all' }} />)
      expect(screen.getByRole('heading', { name: 'Idé fire' })).toHaveFocus()
      // The browser's back button: the heading that had the focus leaves with the idea.
      rerender(<Module location={{ isItemOpen: false, itemKey: '4', folderPath: 'all' }} />)
      expect(screen.getByRole('link', { name: 'Idé fire i tabellen' })).toHaveFocus()
    })

    it("leaves the focus on the menu's link, which stays as the idea opens", () => {
      const { rerender } = render(<Module location={{ isItemOpen: false, folderPath: 'all' }} />)
      const menuLink = screen.getByRole('link', { name: 'Idé fire' })
      menuLink.focus()
      rerender(<Module location={{ isItemOpen: true, itemKey: '4', folderPath: 'all' }} />)
      expect(menuLink).toHaveFocus()
    })

    it("gives the card of the view left the focus when an idea's page goes to the start page", () => {
      const { rerender } = render(
        <Module location={{ isItemOpen: true, itemKey: '4', folderPath: 'all' }} />
      )
      screen.getByRole('heading', { name: 'Idé fire' }).focus()
      // The idea has no link on the start page: the view left decides.
      rerender(<Module location={{ isItemOpen: false, folderPath: '' }} />)
      expect(screen.getByRole('link', { name: 'Alle ideer' })).toHaveFocus()
    })

    /** A module that keeps its table behind the item opened from it, and may lose the item's row. */
    const Kept: React.FC<{ location: IListLocation; hasRow?: boolean }> = ({
      location,
      hasRow = true
    }) => {
      const container = React.useRef<HTMLDivElement>(null)
      useNavigationFocus(location, container, { onlyWhenLost: true })
      return (
        <div ref={container}>
          <nav aria-label='Meny'>
            <a href='#view=all' aria-current='page'>
              Alle ideer
            </a>
          </nav>
          <section key='table' {...(location.isItemOpen ? { inert: '' } : {})}>
            {hasRow && (
              <a href='#ideaId=4' {...{ [NAVIGATION_KEY_ATTRIBUTE]: '4' }}>
                Idé fire i tabellen
              </a>
            )}
          </section>
          {location.isItemOpen && (
            <h2 {...{ [NAVIGATION_FOCUS_ATTRIBUTE]: true }} tabIndex={-1}>
              Idé fire
            </h2>
          )}
        </div>
      )
    }

    it('gives an idea its heading when the table is kept behind it, and the link the focus back', () => {
      const { rerender } = render(<Kept location={{ isItemOpen: false }} />)
      screen.getByRole('link', { name: 'Idé fire i tabellen' }).focus()
      rerender(<Kept location={{ isItemOpen: true, itemKey: '4' }} />)
      expect(screen.getByRole('heading', { name: 'Idé fire' })).toHaveFocus()
      rerender(<Kept location={{ isItemOpen: false }} />)
      expect(screen.getByRole('link', { name: 'Idé fire i tabellen' })).toHaveFocus()
    })

    it("gives the menu's current view the focus when the idea closed has left the table", () => {
      const { rerender } = render(<Kept location={{ isItemOpen: true, itemKey: '4' }} />)
      screen.getByRole('heading', { name: 'Idé fire' }).focus()
      rerender(<Kept location={{ isItemOpen: false }} hasRow={false} />)
      expect(screen.getByRole('link', { name: 'Alle ideer' })).toHaveFocus()
    })
  })
})
