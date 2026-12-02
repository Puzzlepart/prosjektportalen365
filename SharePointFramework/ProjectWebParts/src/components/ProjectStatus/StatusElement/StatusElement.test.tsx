jest.mock('@fluentui/react-components', () => {
  const actual = jest.requireActual('@fluentui/react-components')
  const React = jest.requireActual('react')
  const PopoverContext = React.createContext({
    open: false,
    setOpen: (_open: boolean) => undefined
  })
  /** Provides the icon preview without Fluent's asynchronous positioning work. */
  const Popover = ({ children }: any) => {
    const [open, setOpen] = React.useState(false)
    return React.createElement(PopoverContext.Provider, { value: { open, setOpen } }, children)
  }
  /** Opens and closes the preview as its trigger is hovered, as Fluent does for `openOnHover`. */
  const PopoverTrigger = ({ children }: any) => {
    const { setOpen } = React.useContext(PopoverContext)
    return React.cloneElement(children, {
      onMouseEnter: () => setOpen(true),
      onMouseLeave: () => setOpen(false)
    })
  }
  /** Renders the popover surface only while the preview is open. */
  const PopoverSurface = ({ children, ...props }: any) => {
    const { open } = React.useContext(PopoverContext)
    return open
      ? React.createElement('div', { role: 'dialog', 'aria-label': props['aria-label'] }, children)
      : null
  }
  return { __esModule: true, ...actual, Popover, PopoverTrigger, PopoverSurface }
})

import { fireEvent, render, screen } from '@testing-library/react'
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
    const host = screen.getByRole('button', { name: 'Fremdrift: Grønn' })
    expect(host.querySelector('.element')).toBeNull()
    expect(host.querySelector('.icon')).not.toBeNull()
  })

  it('shows the status summary in a popover when the icon is hovered', () => {
    renderElement({ iconsOnly: true })
    const host = screen.getByRole('button', { name: 'Fremdrift: Grønn' })
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.mouseEnter(host)
    expect(screen.getByRole('dialog', { name: 'Fremdrift: Grønn' })).toHaveTextContent(
      'Fremdrift'
    )
    expect(screen.getByRole('dialog')).toHaveTextContent('Grønn')
    expect(screen.getByRole('dialog')).toHaveTextContent('Alle milepæler er nådd.')
  })

  it('describes an icon shown alone by its comment only, not by its name again (WCAG 4.1.2)', () => {
    renderElement({ iconsOnly: true })
    expect(screen.getByRole('button', { name: 'Fremdrift: Grønn' })).toHaveAccessibleDescription(
      /^Alle milepæler er nådd\.\s?Neste fase starter i mars\.$/
    )
  })

  it('leaves an icon shown alone without a description when its section has no comment', () => {
    renderElement({ iconsOnly: true }, { ...headerProps, comment: '' })
    expect(screen.getByRole('button', { name: 'Fremdrift: Grønn' })).not.toHaveAttribute(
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
    expect(screen.getByRole('button', { name: 'Fremdrift' })).toBeInTheDocument()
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
