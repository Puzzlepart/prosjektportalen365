// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. `UserMessage` is stood in for by one that shows what it is
// given.
jest.mock('../UserMessage', () => ({
  UserMessage: (props: any) => {
    const React = jest.requireActual('react')
    return React.createElement(
      'div',
      { 'data-testid': 'message', 'data-intent': props.intent, className: props.className },
      React.createElement('strong', null, props.title),
      React.createElement('p', null, props.text)
    )
  }
}))

import { render, screen } from '@testing-library/react'
import strings from 'SharedLibraryStrings'
import * as React from 'react'
import { ShieldedProjectUnresolvedMessage } from '.'

describe('ShieldedProjectUnresolvedMessage', () => {
  it('warns that the project data is not available, in the words of the error for it', () => {
    render(<ShieldedProjectUnresolvedMessage className='placed' />)
    const message = screen.getByTestId('message')
    expect(message).toHaveAttribute('data-intent', 'warning')
    expect(message).toHaveClass('placed')
    expect(message).toHaveTextContent(strings.ShieldedProjectUnresolvedErrorTitle)
    expect(message).toHaveTextContent(strings.ShieldedProjectUnresolvedErrorText)
  })

  it('warns that nothing can be changed where the data is still shown', () => {
    render(<ShieldedProjectUnresolvedMessage readOnly />)
    const message = screen.getByTestId('message')
    expect(message).toHaveAttribute('data-intent', 'warning')
    expect(message).toHaveTextContent(strings.ShieldedProjectUnresolvedReadOnlyTitle)
    expect(message).toHaveTextContent(strings.ShieldedProjectUnresolvedReadOnlyText)
    expect(message).not.toHaveTextContent(strings.ShieldedProjectUnresolvedErrorTitle)
  })
})
