import { act, cleanup, render, screen } from '@testing-library/react'
import React, { FC } from 'react'
import { ErrorBoundary } from '.'

/** A component of a program web part that fails to render. */
const FailingProgram: FC = () => {
  throw new Error('Kunne ikke lese programmet')
}

/**
 * The program web parts' own error boundary: it shows the error where React would have emptied
 * the web part, hands the base web part the error and React's component stack, and shows the
 * reference of the error's report (level 4) when it gets one back.
 */
describe('ErrorBoundary', () => {
  let consoleError: jest.SpyInstance

  beforeEach(() => {
    // React logs the error the boundary is given.
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  afterEach(async () => {
    cleanup()
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    consoleError.mockRestore()
  })

  it("gives the error and React's component stack, and shows the reference it gets back", () => {
    const onError = jest.fn((_error: Error, _componentStack?: string) => 'c41f7a2e')
    render(
      <ErrorBoundary onError={onError}>
        <FailingProgram />
      </ErrorBoundary>
    )
    expect(onError).toHaveBeenCalledTimes(1)
    const [error, componentStack] = onError.mock.calls[0]
    expect(error.message).toBe('Kunne ikke lese programmet')
    expect(componentStack).toContain('FailingProgram')
    expect(screen.getByText('Kunne ikke lese programmet')).toBeInTheDocument()
    expect(screen.getByText(/^Referanse:/)).toHaveTextContent('Referanse: C41F-7A2E')
  })

  it('shows no reference when the error is in no report', () => {
    render(
      <ErrorBoundary onError={() => undefined}>
        <FailingProgram />
      </ErrorBoundary>
    )
    expect(screen.getByText('Kunne ikke lese programmet')).toBeInTheDocument()
    expect(screen.queryByText(/^Referanse:/)).toBeNull()
  })

  it('renders what it holds while nothing fails', () => {
    const onError = jest.fn(() => undefined)
    render(
      <ErrorBoundary onError={onError}>
        <p>Programmet</p>
      </ErrorBoundary>
    )
    expect(screen.getByText('Programmet')).toBeInTheDocument()
    expect(onError).not.toHaveBeenCalled()
  })
})
