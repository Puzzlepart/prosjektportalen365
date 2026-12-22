// jest.mock must come BEFORE the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mock calls are not hoisted.
jest.mock('@fluentui/react-components', () => {
  const actual = jest.requireActual('@fluentui/react-components')
  const React = jest.requireActual('react')
  const PopoverContext = React.createContext({ open: false, toggle: () => undefined })
  /** Opens and closes without Fluent's positioning, which costs seconds per test under jsdom. */
  const Popover = ({ children }: any) => {
    const [open, setOpen] = React.useState(false)
    return React.createElement(
      PopoverContext.Provider,
      { value: { open, toggle: () => setOpen((current: boolean) => !current) } },
      children
    )
  }
  /** Toggles the stand-in on a click of its trigger, and tells whether it is open. */
  const PopoverTrigger = ({ children }: any) => {
    const { open, toggle } = React.useContext(PopoverContext)
    return React.cloneElement(children, { onClick: toggle, 'aria-expanded': open })
  }
  /** Shows what the popover holds while it is open. */
  const PopoverSurface = ({ children }: any) => {
    const { open } = React.useContext(PopoverContext)
    return open ? React.createElement('div', { role: 'dialog' }, children) : null
  }
  return { __esModule: true, ...actual, Popover, PopoverTrigger, PopoverSurface }
})

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import strings from 'SharedLibraryStrings'
import resource from 'SharedResources'
import * as React from 'react'
import { ShieldedIndicator } from '.'
import { format } from '../../util'

afterEach(async () => {
  cleanup()
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
})

describe('ShieldedIndicator', () => {
  it('is a tag named after its text, its shield hidden from screen readers', async () => {
    const { container } = render(<ShieldedIndicator />)
    const tag = screen.getByRole('button', { name: strings.ShieldedIndicatorText })
    // The text names the tag: the shield beside it is decoration.
    const shields = tag.querySelectorAll('svg')
    expect(shields.length).toBeGreaterThan(0)
    shields.forEach((shield) => expect(shield).toHaveAttribute('aria-hidden', 'true'))
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('opens what shielding means, naming the insight group as the template does', () => {
    render(<ShieldedIndicator />)
    fireEvent.click(screen.getByRole('button', { name: strings.ShieldedIndicatorText }))
    const info = screen.getByRole('dialog')
    expect(info).toHaveTextContent(strings.ShieldedIndicatorInfoTitle)
    expect(info).toHaveTextContent(
      format(strings.ShieldedIndicatorInfoText, resource.Security_SiteGroup_PortfolioInsight_Title)
    )
  })
})
