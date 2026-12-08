import { render, screen } from '@testing-library/react'
import * as React from 'react'
import {
  IListLocation,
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
})
