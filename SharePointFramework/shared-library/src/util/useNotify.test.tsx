import { FluentProvider, Toaster } from '@fluentui/react-components'
import { act, cleanup, render, screen } from '@testing-library/react'
import * as React from 'react'
import { useNotify } from './useNotify'

/**
 * What an action tells in its web part's toaster (WCAG 4.1.3): the title, and the body under it
 * when there is one. What each action tells is tested with it.
 */
const TOASTER_ID = 'list-toaster'

/** Renders a toaster and gives the hook's function for it. */
function renderToaster() {
  let notify: ReturnType<typeof useNotify>
  /** Captures the function under the toaster's provider. */
  const Probe: React.FC = () => {
    notify = useNotify(TOASTER_ID)
    return null
  }
  render(
    <FluentProvider>
      <Toaster toasterId={TOASTER_ID} />
      <Probe />
    </FluentProvider>
  )
  return () => notify
}

afterEach(async () => {
  cleanup()
  // The toaster keeps a timer for the toast; let it settle before the next test.
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
})

describe('useNotify', () => {
  it('shows a toast with the title, and the body under it', async () => {
    const notify = renderToaster()
    act(() => notify()('success', '2 elementer er slettet', 'Fra listen Risikoer'))
    const title = await screen.findByText('2 elementer er slettet')
    expect(screen.getByText('Fra listen Risikoer')).toBeInTheDocument()
    expect(title.compareDocumentPosition(screen.getByText('Fra listen Risikoer'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    )
  })

  it('shows the title alone when there is no body', async () => {
    const notify = renderToaster()
    act(() => notify()('error', 'Slettingen feilet'))
    // By its title: for half a second the toaster's own live region holds the same text.
    const toast = (
      await screen.findByText('Slettingen feilet', { selector: '.fui-ToastTitle' })
    ).closest('.fui-Toast')
    expect(toast).not.toBeNull()
    expect(toast.querySelector('.fui-ToastBody')).toBeNull()
  })
})
