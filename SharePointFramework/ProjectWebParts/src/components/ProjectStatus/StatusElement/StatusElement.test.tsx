// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. Fluent's Tooltip is the real one, which also notes where each
// tooltip was told to place itself: jsdom lays nothing out, so no test here can see it hidden.
const placed: Array<{ target?: { getBoundingClientRect: () => DOMRect } }> = []
jest.mock('@fluentui/react-components', () => {
  const actual = jest.requireActual('@fluentui/react-components')
  const { createElement } = jest.requireActual('react')
  const Tooltip = (props: any) => {
    placed.push(props.positioning ?? {})
    return createElement(actual.Tooltip, props)
  }
  return { ...actual, Tooltip }
})

import { render, screen } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import strings from 'ProjectWebPartsStrings'
import * as React from 'react'
import { SectionContext } from '../Sections/context'
import { StatusElement } from './StatusElement'

/**
 * A section's status element: the label, the value and the comment, the comment truncated when
 * asked, and the icon-only variant that carries the label for screen readers.
 */
const headerProps = {
  label: 'Fremdrift',
  value: 'Grønn',
  comment: 'Alle milepæler er nådd.\nNeste fase starter i mars.',
  iconName: 'CheckmarkCircle',
  iconSize: 30,
  iconColor: '#107c10'
}

function renderElement(props: Record<string, any> = {}, header: Record<string, any> = headerProps) {
  return render(
    <SectionContext.Provider value={{ headerProps: header, section: {} } as any}>
      <StatusElement {...props} />
    </SectionContext.Provider>
  )
}

beforeEach(() => {
  placed.length = 0
})

describe('StatusElement', () => {
  it('shows the label, the value and the comment with its line breaks', () => {
    renderElement()
    expect(screen.getByText('Fremdrift')).toBeInTheDocument()
    expect(screen.getByText('Grønn')).toHaveAttribute(
      'title',
      `${strings.StatusElementText} Fremdrift: Grønn`
    )
    const comment = screen.getByText(/Alle milepæler er nådd/)
    expect(comment.innerHTML).toContain('<br>')
    expect(comment).toHaveTextContent('Neste fase starter i mars.')
  })

  it('truncates the comment to the given length', () => {
    renderElement({ truncateComment: 10 })
    expect(screen.getByText('Alle milep...')).toBeInTheDocument()
  })

  it('shows only the icon, named by its section and its status for screen readers, when asked', () => {
    renderElement({ iconsOnly: true, iconSize: 18 })
    // The status is the point of the icon, which shows it by its colour alone (WCAG 1.1.1).
    const host = screen.getByRole('img', { name: 'Fremdrift: Grønn' })
    expect(host.querySelector('.element')).toBeNull()
    expect(host.querySelector('.icon')).not.toBeNull()
  })

  it.each([
    ['an icon shown alone', { iconsOnly: true }, () => screen.getByRole('img')],
    [
      'a truncated comment',
      { truncateComment: 10 },
      () => screen.getByText('Alle milep...').closest('.tooltipHost')
    ]
  ])(
    'places the tooltip of %s against a stand-in for its host, which no cell clips (#1814)',
    (_, props, getHost) => {
      // Placed against the host itself, Fluent hid the tooltip as escaped from the summary
      // section's cell (`overflow: hidden`): the status summary never showed from 1.15.0.
      renderElement(props)
      const host = getHost() as HTMLElement
      const box = { left: 40, top: 300, width: 20, height: 20 } as DOMRect
      jest.spyOn(host, 'getBoundingClientRect').mockReturnValue(box)
      const { target } = placed[placed.length - 1]
      expect(target).not.toBeInstanceOf(Element)
      expect(target.getBoundingClientRect()).toBe(box)
    }
  )

  it('wraps nothing in a tooltip where the whole status is shown', () => {
    renderElement()
    expect(placed).toEqual([])
  })

  it('describes an icon shown alone by its comment only, not by its name again (WCAG 4.1.2)', () => {
    // As the tooltip's description it was read «Fremdrift: Foran plan Fremdrift Foran plan».
    renderElement({ iconsOnly: true })
    expect(screen.getByRole('img', { name: 'Fremdrift: Grønn' })).toHaveAccessibleDescription(
      /^Alle milepæler er nådd\.\s?Neste fase starter i mars\.$/
    )
  })

  it('leaves an icon shown alone without a description when its section has no comment', () => {
    renderElement({ iconsOnly: true }, { ...headerProps, comment: '' })
    expect(screen.getByRole('img', { name: 'Fremdrift: Grønn' })).not.toHaveAttribute(
      'aria-describedby'
    )
  })

  it('shows a summation beside the value when the section has one', () => {
    renderElement({
      summation: { description: 'Sum budsjett', result: '1200', renderAs: 'currency' }
    })
    expect(screen.getByText('Sum budsjett')).toBeInTheDocument()
    expect(screen.getByText((content) => /1\D{0,2}200/.test(content))).toBeInTheDocument()
  })

  it('names an icon without a status by its section alone', () => {
    renderElement({ iconsOnly: true }, { ...headerProps, value: '' })
    expect(screen.getByRole('img', { name: 'Fremdrift' })).toBeInTheDocument()
  })

  it('has a mark beside its icon whose shape tells the status, as the colour does (WCAG 1.4.1)', () => {
    const { container } = renderElement()
    expect(container.querySelector('.icon [data-status-mark]')).toHaveAttribute(
      'data-status-mark',
      'CheckmarkCircle'
    )
  })

  it('has the mark when it shows only the icon, too', () => {
    const { container } = renderElement({ iconsOnly: true })
    expect(container.querySelector('[data-status-mark]')).toHaveAttribute(
      'data-status-mark',
      'CheckmarkCircle'
    )
  })

  it("takes the status value's own icon as the mark, and has none where neither tells the status", () => {
    const { container, rerender } = renderElement({}, { ...headerProps, statusIconName: 'Flag' })
    expect(container.querySelector('[data-status-mark]')).toHaveAttribute(
      'data-status-mark',
      'Flag'
    )
    rerender(
      <SectionContext.Provider
        value={{ headerProps: { ...headerProps, iconColor: '#444' }, section: {} } as any}
      >
        <StatusElement />
      </SectionContext.Provider>
    )
    expect(container.querySelector('[data-status-mark]')).toBeNull()
  })

  it("is the section's heading when it heads a section, and breaks no rule axe can check (WCAG 1.3.1)", async () => {
    const { container, rerender } = renderElement({ asHeading: true })
    expect(screen.getByRole('heading', { level: 3, name: 'Fremdrift' })).toBeInTheDocument()
    expect(await axeComponent(container)).toHaveNoViolations()
    // In the summary, among the other sections' elements, it is no heading.
    rerender(
      <SectionContext.Provider value={{ headerProps, section: {} } as any}>
        <StatusElement />
      </SectionContext.Provider>
    )
    expect(screen.queryByRole('heading')).toBeNull()
  })
})
