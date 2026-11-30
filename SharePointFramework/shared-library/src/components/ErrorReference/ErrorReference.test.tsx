import { render, screen } from '@testing-library/react'
import React from 'react'
import { ErrorReference } from '.'

/**
 * The reference code of a diagnostic report (level 4), under the error it was made for: the user
 * quotes it, and support finds the report by it.
 */
describe('ErrorReference', () => {
  it('shows the code in capitals and in two groups of four, with its label', () => {
    render(<ErrorReference reference='c41f7a2e' className='egen' />)
    const line = screen.getByText(/^Referanse:/)
    expect(line).toHaveTextContent('Referanse: C41F-7A2E')
    expect(line).toHaveClass('egen')
    expect(screen.getByText('C41F-7A2E').tagName).toBe('SPAN')
  })

  it('shows a code of another shape as it is, in capitals', () => {
    render(<ErrorReference reference='abc' />)
    expect(screen.getByText(/^Referanse:/)).toHaveTextContent('Referanse: ABC')
  })

  it.each([undefined, '', '  '])('shows nothing for the reference %p', (reference) => {
    const { container } = render(<ErrorReference reference={reference} />)
    expect(container).toBeEmptyDOMElement()
  })
})
